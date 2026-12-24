import {
	CheckCircleIcon,
	CircleDashedIcon,
	type Icon,
	type IconWeight,
	InfoIcon,
	WarningCircleIcon,
	XCircleIcon,
} from "@phosphor-icons/react";
import { twMerge } from "tailwind-merge";
import type { OutputStatus, TestVerdict } from "@/lib/tests/_index";

type Status = "pending" | OutputStatus | TestVerdict;

const STYLES: Record<
	Status,
	{ icon: Icon; weight: IconWeight; color: string }
> = {
	pending: { icon: CircleDashedIcon, weight: "bold", color: "text-ink-muted" },
	passed: { icon: CheckCircleIcon, weight: "fill", color: "text-pass" },
	"passed-optional": {
		icon: CheckCircleIcon,
		weight: "bold",
		color: "text-pass",
	},
	info: { icon: InfoIcon, weight: "fill", color: "text-ink-muted" },
	absent: { icon: InfoIcon, weight: "fill", color: "text-ink-muted" },
	warn: { icon: WarningCircleIcon, weight: "fill", color: "text-warn" },
	error: { icon: XCircleIcon, weight: "fill", color: "text-fail" },
};

/** Icon for a test's verdict or for one of its outputs; dashed while the test has not run */
export function StatusIcon({
	status,
	size,
	className,
}: {
	status: Status;
	size: number;
	className?: string;
}) {
	const { icon: StyledIcon, weight, color } = STYLES[status];
	return (
		<StyledIcon
			weight={weight}
			size={size}
			className={twMerge("flex-none", color, className)}
		/>
	);
}
