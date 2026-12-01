import { render, screen } from "@testing-library/react";
import AnimatedNumber from "../animated-number";

describe("AnimatedNumber", () => {
  const originalMatchMedia = window.matchMedia;
  const originalRequestAnimationFrame = window.requestAnimationFrame;
  const matchMedia = jest.fn();
  const requestAnimationFrame = jest.fn();

  beforeEach(() => {
    matchMedia.mockReturnValue({ matches: true });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: matchMedia,
    });
    Object.defineProperty(window, "requestAnimationFrame", {
      configurable: true,
      value: requestAnimationFrame,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: originalMatchMedia,
    });
    Object.defineProperty(window, "requestAnimationFrame", {
      configurable: true,
      value: originalRequestAnimationFrame,
    });
    jest.clearAllMocks();
  });

  it("keeps the final value available to assistive technology", () => {
    render(
      <AnimatedNumber
        value={24.8}
        prefix="+"
        suffix="%"
        decimals={1}
        decimalSeparator=","
      />,
    );

    expect(
      screen.getByText("+24,8%", { selector: ".sr-only" }),
    ).toBeInTheDocument();
    expect(matchMedia).toHaveBeenCalledWith("(prefers-reduced-motion: reduce)");
    expect(requestAnimationFrame).not.toHaveBeenCalled();
  });
});
