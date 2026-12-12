function SkeletonBar({ className = "" }: { className?: string }) {
  return <div className={`website-skeleton-shimmer ${className}`} />;
}

export default function WebsiteLoadingSkeleton() {
  return (
    <main
      className="website-loading-screen"
      aria-label="Loading page"
      aria-busy="true"
    >
      <div className="website-loading-inner">
        <div className="website-loading-heading">
          <SkeletonBar className="website-skeleton-title" />
          <SkeletonBar className="website-skeleton-subtitle" />
        </div>

        <div className="website-loading-content">
          <SkeletonBar className="website-skeleton-panel website-skeleton-panel-large" />
          <SkeletonBar className="website-skeleton-panel website-skeleton-panel-small" />
        </div>
      </div>
    </main>
  );
}