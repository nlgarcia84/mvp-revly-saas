import prisma from "@/lib/db";
import {
  getBusinessAccounts,
  getBusinessLocations,
} from "@/lib/google-business-profile";
import { NextResponse } from "next/server";

// Google nos llama aquí tras autorizar (o denegar) el acceso.
//   1. Intercambiamos el "code" por access + refresh token.
//   2. Obtenemos la cuenta y la ubicación de Business Profile.
//   3. Guardamos todo y volvemos a Settings.
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get("code");
    const authError = searchParams.get("error");
    const state = searchParams.get("state") ?? "";
    const [businessId, requestedReturnTo] = state.split(":");
    const returnTo = requestedReturnTo === "reputacion" ? "reputacion" : "redes";

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const settingsUrl = businessId
      ? `${appUrl}/business/${businessId}/${returnTo}`
      : `${appUrl}/business`;

    if (authError) {
      return NextResponse.redirect(`${settingsUrl}?bp_error=Acceso denegado`);
    }
    if (!code) {
      return NextResponse.redirect(
        `${settingsUrl}?bp_error=No se recibió código de autorización`,
      );
    }
    if (!businessId) {
      return NextResponse.redirect(
        `${appUrl}/business?bp_error=ID de negocio no encontrado`,
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID!;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET!;
    const redirectUri = `${appUrl}/api/google-business/callback`;

    // Intercambiamos el código por tokens.
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenResponse.ok) {
      const errorStatus = tokenResponse.status;
      console.error(
        `[GoogleBusiness/Callback] Error intercambiando código | HTTP ${errorStatus}`,
      );
      return NextResponse.redirect(
        `${settingsUrl}?bp_error=Error al obtener tokens de Google (${errorStatus})`,
      );
    }

    const tokens = await tokenResponse.json();
    const accessToken = tokens.access_token;
    const refreshToken = tokens.refresh_token;
    const expiresIn = tokens.expires_in ?? 3600;
    const expiresAt = new Date(Date.now() + expiresIn * 1000);

    // Primera cuenta de Business Profile.
    const accountsResult = await getBusinessAccounts(accessToken);
    if (accountsResult.error) {
      return NextResponse.redirect(
        `${settingsUrl}?bp_error=${encodeURIComponent(`Google Business Profile no está disponible para esta cuenta o región (cuentas). Detalle: ${accountsResult.error.slice(0, 500)}`)}`,
      );
    }

    const accounts = accountsResult.accounts;
    if (accounts.length === 0) {
      return NextResponse.redirect(
        `${settingsUrl}?bp_error=No se ha encontrado ningún Perfil de Empresa asociado a esta cuenta de Google. Usa una cuenta que sea propietaria o administradora del perfil, o añade este correo como usuario del perfil en Google Business Profile.`,
      );
    }

    const firstAccountId = accounts[0].name; // "accounts/123456789"
    const firstAccountName = accounts[0].accountName ?? "";

    // Business Information devuelve los nombres como "locations/{id}" y no
    // conserva la cuenta en el recurso. Listamos cada cuenta por separado para
    // no perder la relación cuenta -> ubicación.
    const locationsByAccount = await Promise.all(
      accounts.map(async (account: any) => ({
        account,
        result: await getBusinessLocations(accessToken, account.name),
      })),
    );
    const failedLocationRequest = locationsByAccount.find(
      ({ result }) => result.error,
    );
    if (failedLocationRequest && locationsByAccount.every(({ result }) => result.error)) {
      return NextResponse.redirect(
        `${settingsUrl}?bp_error=${encodeURIComponent(`Google Business Profile no está disponible para esta cuenta o región (ubicaciones). Detalle: ${failedLocationRequest.result.error?.slice(0, 500)}`)}`,
      );
    }

    const locations = locationsByAccount.flatMap(({ account, result }) =>
      result.locations.map((location: any) => ({
        account,
        location,
      })),
    );
    if (locations.length === 0) {
      return NextResponse.redirect(
        `${settingsUrl}?bp_error=No se encontraron ubicaciones en tu cuenta de Business Profile`,
      );
    }

    // Preferimos la ubicación cuyo nombre coincida con el negocio.
    const business = await prisma.business.findUnique({
      where: { id: businessId },
    });

    let selectedLocation = locations[0];
    if (business) {
      const matchingLocation = locations.find(({ location }) =>
        location.title?.toLowerCase().includes(business.name.toLowerCase()),
      );
      if (matchingLocation) selectedLocation = matchingLocation;
    }

    const locationId = selectedLocation.location.name;
    const selectedAccountId = selectedLocation.account.name ?? firstAccountId;
    const selectedAccount = selectedLocation.account;
    const selectedAccountName =
      selectedAccount?.accountName ?? firstAccountName;

    // Guardamos tokens e IDs de la misma cuenta que posee la ubicación.
    await prisma.business.update({
      where: { id: businessId },
      data: {
        googleBusinessAccessToken: accessToken,
        googleBusinessRefreshToken: refreshToken,
        googleBusinessTokenExpiry: expiresAt,
        googleBusinessAccountId: selectedAccountId,
        googleBusinessLocationId: locationId,
      },
    });

    return NextResponse.redirect(
      `${settingsUrl}?bp_success=Conectado correctamente a Google Business Profile (${selectedAccountName})`,
    );
  } catch (error) {
    console.error("[GoogleBusiness/Callback] Error:", error);
    return NextResponse.redirect(new URL("/business", request.url));
  }
}
