type PageLoaderProps = {
  label?: string;
  fullScreen?: boolean;
  size?: 'sm' | 'md' | 'lg';
};

const SIZE_PX = {
  sm: 48,
  md: 72,
  lg: 96,
};

export default function PageLoader({
  label = 'Loading…',
  fullScreen = false,
  size = 'md',
}: PageLoaderProps) {
  const px = SIZE_PX[size];

  const inner = (
    <div className="flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
      <img
        src="/images/ace-logo.png"
        alt=""
        width={px}
        height={px}
        className="ace-page-loader-logo object-contain"
      />
      {label ? (
        <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</p>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="flex min-h-[calc(100vh-8rem)] w-full items-center justify-center py-16">
        {inner}
      </div>
    );
  }

  return inner;
}