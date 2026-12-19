import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Skeleton, {
  SkeletonText,
  SkeletonImage,
  ExpenseListSkeleton,
  TelemetryStripSkeleton,
  CategoryVarianceSkeleton,
  SettingsGridSkeleton,
  PageRouteSkeleton,
} from "./Skeleton";

describe("Skeleton loader system", () => {
  it("renders Skeleton variants with shimmer class and aria-hidden", () => {
    const { container } = render(
      <div>
        <Skeleton variant="circle" width={40} height={40} />
        <Skeleton variant="pill" width={80} height={24} />
      </div>
    );
    const shimmers = container.querySelectorAll(".skeleton-shimmer");
    expect(shimmers).toHaveLength(2);
    expect(shimmers[0]).toHaveStyle({ borderRadius: "50%" });
    expect(shimmers[1]).toHaveStyle({ borderRadius: "999px" });
    expect(shimmers[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("renders SkeletonText with expected number of lines", () => {
    const { container } = render(<SkeletonText lines={3} lastLineWidth="50%" />);
    const lines = container.querySelectorAll(".skeleton-shimmer");
    expect(lines).toHaveLength(3);
    expect(lines[2]).toHaveStyle({ width: "50%" });
  });

  it("reveals SkeletonImage smoothly after image loads", () => {
    const { container } = render(<SkeletonImage src="/favicon.svg" alt="ExoVault logo" />);
    const img = screen.getByAltText("ExoVault logo");
    expect(img).toHaveStyle({ opacity: "0" });
    expect(container.querySelectorAll(".skeleton-shimmer")).toHaveLength(1);

    fireEvent.load(img);
    expect(img).toHaveStyle({ opacity: "1" });
    expect(container.querySelectorAll(".skeleton-shimmer")).toHaveLength(0);
  });

  it("renders section skeletons for telemetry, variance table, expenses, settings, and routes", () => {
    const { rerender, container } = render(<TelemetryStripSkeleton />);
    expect(container.querySelectorAll(".telemetry-card")).toHaveLength(5);

    rerender(<CategoryVarianceSkeleton rows={3} />);
    expect(container.querySelectorAll("tbody tr")).toHaveLength(3);

    rerender(<ExpenseListSkeleton rows={4} showCheckbox showActions />);
    expect(container.querySelectorAll(".expense-item")).toHaveLength(4);

    rerender(<SettingsGridSkeleton />);
    expect(container.querySelectorAll(".settings-grid > .card")).toHaveLength(5);

    rerender(<PageRouteSkeleton route="/expenses" />);
    expect(screen.getByLabelText("Loading workspace")).toHaveAttribute("aria-busy", "true");
  });
});
