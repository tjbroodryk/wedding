type TextButtonProps = {
  label: string;
  disabled: boolean;
  onClick?: () => void;
  children: string;
};

export function TextButton({ label, disabled, onClick, children }: TextButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="cursor-pointer underline disabled:cursor-default disabled:no-underline disabled:opacity-50"
    >
      {children}
    </button>
  );
}
