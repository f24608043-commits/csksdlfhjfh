import { lazy, Suspense, ComponentType } from 'react';

interface LazyLoadProps {
  componentLoader: () => Promise<{ default: ComponentType<any> }>;
  fallback?: React.ReactNode;
  props?: any;
}

export function LazyLoad({ componentLoader, fallback = <div>Loading...</div>, props = {} }: LazyLoadProps) {
  const LazyComponent = lazy(componentLoader);
  
  return (
    <Suspense fallback={fallback}>
      <LazyComponent {...props} />
    </Suspense>
  );
}

// Pre-defined lazy loaded components
export const LazyDashboard = lazy(() => import('@/pages/Dashboard'));
export const LazyExplore = lazy(() => import('@/pages/Explore'));
export const LazyMessagesList = lazy(() => import('@/pages/MessagesList'));
export const LazyProfileEdit = lazy(() => import('@/pages/ProfileEdit'));
export const LazyDMThread = lazy(() => import('@/pages/DMThread'));
