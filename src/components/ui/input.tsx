import { cn } from "@/lib/utils";
import { type InputHTMLAttributes, forwardRef } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => (
  <input
    ref={ref}
    className={cn(
      "h-9 w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 text-sm text-gray-900 dark:text-gray-100 outline-none transition placeholder:text-gray-500 dark:placeholder:text-gray-400 focus:border-brand focus:ring-2 focus:ring-brand/20 disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Input.displayName = "Input";
