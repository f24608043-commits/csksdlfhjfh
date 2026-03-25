# WorkHive Frontend Architecture

## 🎨 Frontend Technology Stack

### Core Technologies
- **Framework**: React 18.2+ with TypeScript 5.0+
- **Build Tool**: Vite 4.0+ (fast development and optimized builds)
- **Package Manager**: npm 9.0+
- **Language**: TypeScript with strict mode enabled

### UI & Styling
- **CSS Framework**: Tailwind CSS 3.3+ with custom design system
- **Component Library**: Custom components with shadcn/ui patterns
- **Icons**: Lucide React (consistent, optimized icon set)
- **Design System**: Instagram-inspired centered layout system

### State Management & Data
- **Server State**: TanStack Query (React Query) v4+
- **Client State**: React Context API for authentication
- **Local State**: React hooks (useState, useReducer)
- **Form State**: React Hook Form for form management

### Routing & Navigation
- **Router**: React Router v6 with lazy loading
- **Route Protection**: Protected routes with authentication guards
- **Navigation**: Instagram-style compact sidebar navigation

### Performance & Optimization
- **Code Splitting**: React.lazy() and Suspense
- **Bundle Optimization**: Vite's automatic code splitting
- **Image Optimization**: Lazy loading with intersection observers
- **Caching**: Multi-layer caching strategy
- **Performance Monitoring**: Custom performance tracking system

---

## 🏗️ Project Structure

```
src/
├── components/              # Reusable UI components
│   ├── layout/             # Layout components
│   │   ├── AppShell.tsx   # Main layout wrapper
│   │   └── TopBar.tsx     # Navigation header
│   ├── Avatar.tsx         # User avatar component
│   ├── AuthProvider.tsx    # Authentication context
│   ├── ProtectedRoute.tsx # Route protection HOC
│   └── LazyLoad.tsx       # Lazy loading utility
├── pages/                  # Page components (lazy loaded)
│   ├── Dashboard.tsx      # Main dashboard page
│   ├── Explore.tsx        # Community discovery
│   ├── MessagesList.tsx   # Direct messages list
│   ├── DMThread.tsx       # Direct message conversation
│   ├── ProfileEdit.tsx    # Profile management
│   ├── Login.tsx          # Authentication pages
│   └── Register.tsx
├── utils/                  # Utility functions
│   ├── performance.ts     # Performance optimization
│   ├── helpers.ts         # General helper functions
│   └── constants.ts       # Application constants
├── types/                  # TypeScript type definitions
│   └── index.ts           # Central type exports
├── integrations/           # External service integrations
│   └── supabase/
│       └── client.ts      # Supabase client configuration
├── hooks/                  # Custom React hooks
│   ├── useAuth.ts         # Authentication hook
│   ├── useDebounce.ts     # Debounced inputs
│   └── usePerformance.ts  # Performance monitoring
├── styles/                 # CSS and styling
│   └── globals.css        # Global styles
├── App.tsx                 # Main application component
├── main.tsx               # Application entry point
└── index.css              # Tailwind CSS and custom styles
```

---

## 🧩 Component Architecture

### 1. Layout System

#### AppShell Component
```typescript
// components/layout/AppShell.tsx
export function AppShell({ children }: { children: React.ReactNode }) {
  // Instagram-style layout with compact sidebar
  return (
    <div className="app-layout">
      <aside className="sidebar">
        {/* 72px compact icon-based sidebar */}
      </aside>
      <div className="app-container">
        <main className="main-content">
          <TopBar />
          {children}
        </main>
      </div>
    </div>
  );
}
```

#### Layout Features
- **Responsive Design**: Mobile bottom navigation, desktop sidebar
- **Centered Content**: 600px max-width main content area
- **Instagram-style**: Compact icon navigation with tooltips
- **Performance**: Optimized rendering with minimal re-renders

### 2. State Management Architecture

#### Authentication Context
```typescript
// components/AuthProvider.tsx
interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<Profile>) => Promise<void>;
}

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Authentication logic with Supabase
  // ...
};
```

#### Data Fetching with React Query
```typescript
// hooks/useCommunities.ts
export function useCommunities() {
  const { profile } = useAuth();
  
  return useQuery({
    queryKey: ['communities', profile?.id],
    queryFn: async () => {
      if (!profile?.id) return [];
      
      const { data } = await supabase
        .from('community_members')
        .select('communities(*)')
        .eq('user_id', profile.id);
      
      return data?.map(m => m.communities) || [];
    },
    enabled: !!profile?.id,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}
```

### 3. Performance Optimization System

#### Lazy Loading Implementation
```typescript
// App.tsx
const DashboardPage = lazy(() => import("@/pages/Dashboard"));
const ExplorePage = lazy(() => import("@/pages/Explore"));

// With loading fallback
<Suspense fallback={<LoadingSpinner />}>
  <Routes>
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/explore" element={<ExplorePage />} />
  </Routes>
</Suspense>
```

#### Performance Monitoring
```typescript
// utils/performance.ts
export class PerformanceMonitor {
  static startMeasure(name: string): void {
    performance.mark(`${name}-start`);
  }

  static endMeasure(name: string): number {
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
    
    const measure = performance.getEntriesByName(name, 'measure')[0];
    return measure.duration;
  }

  static getAverageTime(name: string): number {
    // Calculate average render time
  }
}

// Usage in components
const Component = () => {
  PerformanceMonitor.startMeasure('Component-render');
  
  useEffect(() => {
    PerformanceMonitor.endMeasure('Component-render');
  });

  return <div>Component content</div>;
};
```

#### Caching Strategy
```typescript
// utils/performance.ts
export class PerformanceOptimizer {
  private requestCache = new Map<string, { data: any; timestamp: number; ttl: number }>();

  async cachedRequest<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = 300000 // 5 minutes
  ): Promise<T> {
    const cached = this.requestCache.get(key);
    const now = Date.now();

    if (cached && (now - cached.timestamp) < cached.ttl) {
      return cached.data;
    }

    try {
      const data = await fetcher();
      this.requestCache.set(key, { data, timestamp: now, ttl });
      return data;
    } catch (error) {
      if (cached) return cached.data; // Return stale data
      throw error;
    }
  }
}
```

### 4. Custom Hooks Architecture

#### useDebounce Hook
```typescript
// hooks/useDebounce.ts
export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const debouncedCallback = useMemo(
    () => debounce(callback, delay),
    [callback, delay]
  );

  return debouncedCallback as T;
}

// Usage in search components
const [searchQuery, setSearchQuery] = useState('');
const debouncedSearch = useDebounce(setSearchQuery, 300);

<input onChange={(e) => debouncedSearch(e.target.value)} />
```

#### usePerformance Hook
```typescript
// hooks/usePerformance.ts
export function usePerformance(componentName: string) {
  useEffect(() => {
    PerformanceMonitor.startMeasure(`${componentName}-render`);
    
    return () => {
      const duration = PerformanceMonitor.endMeasure(`${componentName}-render`);
      
      // Log slow renders in development
      if (import.meta.env.DEV && duration > 16) {
        console.warn(`Slow render: ${componentName} took ${duration}ms`);
      }
    };
  }, [componentName]);
}
```

---

## 🎨 Design System

### 1. Instagram-Style Layout System

#### CSS Architecture
```css
/* index.css */
.app-layout {
  display: flex;
  justify-content: center;
  width: 100%;
}

.app-container {
  display: flex;
  width: 100%;
  max-width: 1100px;
}

.sidebar {
  width: 72px; /* Compact icon-based sidebar */
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0;
}

.main-content {
  flex: 1;
  max-width: 600px; /* Instagram-style centered feed */
  margin: 0 auto;
  padding: 20px;
}

/* Responsive behavior */
@media (max-width: 768px) {
  .sidebar {
    position: fixed;
    bottom: 0;
    width: 100%;
    height: 60px;
    flex-direction: row;
    justify-content: space-around;
  }
  
  .main-content {
    padding-bottom: 80px; /* Space for mobile sidebar */
  }
}
```

#### Component Styling Strategy
```typescript
// Consistent component patterns
const Card = ({ children, className = "", ...props }) => (
  <div 
    className={`card ${className}`}
    {...props}
  >
    {children}
  </div>
);

// CSS
.card {
  width: 100%;
  border-radius: 12px;
  padding: 16px;
  background: var(--card);
  border: 1px solid var(--border);
}
```

### 2. Typography & Spacing System

#### Typography Scale
```css
/* Consistent typography */
.text-xs { font-size: 0.75rem; line-height: 1rem; }
.text-sm { font-size: 0.875rem; line-height: 1.25rem; }
.text-base { font-size: 1rem; line-height: 1.5rem; }
.text-lg { font-size: 1.125rem; line-height: 1.75rem; }
.text-xl { font-size: 1.25rem; line-height: 1.75rem; }
.text-2xl { font-size: 1.5rem; line-height: 2rem; }
```

#### Spacing System
```css
/* 4px base unit system */
.space-y-1 > * + * { margin-top: 0.25rem; } /* 4px */
.space-y-2 > * + * { margin-top: 0.5rem; }  /* 8px */
.space-y-3 > * + * { margin-top: 0.75rem; } /* 12px */
.space-y-4 > * + * { margin-top: 1rem; }   /* 16px */
.space-y-6 > * + * { margin-top: 1.5rem; } /* 24px */
```

### 3. Color System

#### CSS Variables
```css
:root {
  /* Light theme colors */
  --background: 0 0% 100%;
  --foreground: 220 9% 10%;
  --card: 0 0% 100%;
  --border: 220 13% 91%;
  --primary: 217 91% 60%;
  --muted: 220 14% 96%;
  
  /* Semantic colors */
  --destructive: 0 84% 60%;
  --success: 142 76% 36%;
  --warning: 38 92% 50%;
}
```

---

## 🚀 Performance Optimization

### 1. Bundle Optimization

#### Vite Configuration
```typescript
// vite.config.ts
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          query: ['@tanstack/react-query'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  optimizeDeps: {
    include: ['react', 'react-dom', 'react-router-dom'],
  },
});
```

#### Code Splitting Strategy
```typescript
// Route-based splitting
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Explore = lazy(() => import('./pages/Explore'));

// Feature-based splitting
const HeavyComponent = lazy(() => import('./components/HeavyComponent'));

// Dynamic imports for conditional features
const AdminPanel = lazy(() => 
  import('./components/AdminPanel').then(module => ({
    default: module.AdminPanel
  }))
);
```

### 2. Image Optimization

#### Lazy Loading Images
```typescript
// components/LazyImage.tsx
export function LazyImage({ src, alt, className, ...props }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef();

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setIsInView(entry.isIntersecting),
      { threshold: 0.1 }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={imgRef} className={className} {...props}>
      {isInView && (
        <img
          src={src}
          alt={alt}
          onLoad={() => setIsLoaded(true)}
          style={{ 
            opacity: isLoaded ? 1 : 0,
            transition: 'opacity 0.3s ease'
          }}
        />
      )}
    </div>
  );
}
```

#### Image Optimization Service
```typescript
// utils/imageOptimization.ts
export class ImageOptimizer {
  static optimizeUrl(url: string, options = {}) {
    const {
      width = 800,
      height,
      quality = 80,
      format = 'auto'
    } = options;

    const params = new URLSearchParams({
      w: width.toString(),
      q: quality.toString(),
      f: format,
    });

    if (height) params.set('h', height.toString());

    return `${url}?${params.toString()}`;
  }

  static generateSrcSet(baseUrl: string, widths = [400, 800, 1200]) {
    return widths
      .map(width => `${this.optimizeUrl(baseUrl, { width })} ${width}w`)
      .join(', ');
  }
}
```

### 3. Virtual Scrolling

#### Virtual List Component
```typescript
// components/VirtualList.tsx
export function VirtualList<T>({ 
  items, 
  itemHeight, 
  containerHeight, 
  renderItem 
}: VirtualListProps<T>) {
  const [scrollTop, setScrollTop] = useState(0);
  
  const { visibleItems, startIndex } = useMemo(() => {
    return PerformanceOptimizer.getInstance().generateVisibleItems(
      items, 
      scrollTop, 
      containerHeight, 
      itemHeight
    );
  }, [items, scrollTop, containerHeight, itemHeight]);

  return (
    <div
      style={{ height: containerHeight, overflow: 'auto' }}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        {visibleItems.map((item, index) => (
          <div
            key={startIndex + index}
            style={{
              position: 'absolute',
              top: (startIndex + index) * itemHeight,
              height: itemHeight,
              width: '100%',
            }}
          >
            {renderItem(item, startIndex + index)}
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 4. Memory Management

#### Component Cleanup
```typescript
// Proper cleanup patterns
const Component = () => {
  const [data, setData] = useState(null);
  
  useEffect(() => {
    let isMounted = true;
    
    fetchData().then(result => {
      if (isMounted) {
        setData(result);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  return <div>{/* component content */}</div>;
};
```

#### Event Listener Management
```typescript
// Custom hook for event listeners
export function useEventListener(
  event: string,
  handler: (event: Event) => void,
  element: HTMLElement | Window = window
) {
  useEffect(() => {
    element.addEventListener(event, handler);
    
    return () => {
      element.removeEventListener(event, handler);
    };
  }, [event, handler, element]);
}
```

---

## 🔧 Development Experience

### 1. TypeScript Configuration

#### Strict Type Checking
```json
// tsconfig.json
{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "exactOptionalPropertyTypes": true
  }
}
```

#### Type Definitions
```typescript
// types/index.ts
export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  bio?: string;
  avatar_url?: string;
  is_superadmin: boolean;
}

export interface Community {
  id: string;
  name: string;
  slug: string;
  description?: string;
  avatar_url?: string;
  is_private: boolean;
  created_at: string;
}

// API response types
export interface ApiResponse<T> {
  data: T;
  error?: string;
  message?: string;
}
```

### 2. ESLint & Prettier Configuration

#### ESLint Rules
```json
// .eslintrc.json
{
  "extends": [
    "@typescript-eslint/recommended",
    "plugin:react-hooks/recommended",
    "plugin:react/recommended"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "react-hooks/exhaustive-deps": "warn",
    "prefer-const": "error",
    "no-var": "error"
  }
}
```

#### Prettier Configuration
```json
// .prettierrc
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2
}
```

### 3. Hot Module Replacement (HMR)

#### Vite HMR Configuration
```typescript
// vite.config.ts
export default defineConfig({
  server: {
    hmr: {
      overlay: true,
    },
  },
  plugins: [
    react({
      // Enable fast refresh
      fastRefresh: true,
    }),
  ],
});
```

---

## 📱 Responsive Design

### 1. Breakpoint System

#### CSS Breakpoints
```css
/* Tailwind CSS breakpoints */
/* sm: 640px, md: 768px, lg: 1024px, xl: 1280px, 2xl: 1536px */

/* Custom breakpoints for WorkHive */
@media (max-width: 768px) {
  /* Mobile styles */
}

@media (min-width: 769px) and (max-width: 1024px) {
  /* Tablet styles */
}

@media (min-width: 1025px) {
  /* Desktop styles */
}
```

#### Responsive Components
```typescript
// hooks/useResponsive.ts
export function useResponsive() {
  const [screenSize, setScreenSize] = useState({
    width: window.innerWidth,
    height: window.innerHeight,
  });

  useEffect(() => {
    const handleResize = () => {
      setScreenSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return {
    isMobile: screenSize.width < 768,
    isTablet: screenSize.width >= 768 && screenSize.width < 1024,
    isDesktop: screenSize.width >= 1024,
    ...screenSize,
  };
}
```

### 2. Mobile-First Design

#### CSS Strategy
```css
/* Mobile-first approach */
.component {
  /* Mobile styles (default) */
  padding: 1rem;
}

@media (min-width: 768px) {
  .component {
    /* Tablet styles */
    padding: 1.5rem;
  }
}

@media (min-width: 1024px) {
  .component {
    /* Desktop styles */
    padding: 2rem;
  }
}
```

---

## 🧪 Testing Strategy

### 1. Unit Testing

#### Component Testing with React Testing Library
```typescript
// components/__tests__/Button.test.tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from './Button';

describe('Button', () => {
  it('renders with correct text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<Button onClick={handleClick}>Click me</Button>);
    
    fireEvent.click(screen.getByRole('button'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### 2. Integration Testing

#### Route Testing
```typescript
// __tests__/routing.test.tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { App } from '../App';

describe('App Routing', () => {
  it('renders login page by default', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );
    
    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });

  it('redirects to login for protected routes', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <App />
      </MemoryRouter>
    );
    
    expect(screen.getByText('Sign In')).toBeInTheDocument();
  });
});
```

### 3. Performance Testing

#### Component Performance Tests
```typescript
// __tests__/performance.test.tsx
import { render, act } from '@testing-library/react';
import { PerformanceMonitor } from '../utils/performance';
import { HeavyComponent } from './HeavyComponent';

describe('Performance', () => {
  it('renders within performance budget', () => {
    PerformanceMonitor.startMeasure('HeavyComponent-render');
    
    act(() => {
      render(<HeavyComponent />);
    });
    
    const duration = PerformanceMonitor.endMeasure('HeavyComponent-render');
    expect(duration).toBeLessThan(100); // 100ms budget
  });
});
```

---

## 📊 Analytics & Monitoring

### 1. Performance Analytics

#### Custom Analytics Hook
```typescript
// hooks/useAnalytics.ts
export function useAnalytics() {
  const trackEvent = (eventName: string, properties?: Record<string, any>) => {
    // Send to analytics service
    if (import.meta.env.PROD) {
      // Production analytics
      window.gtag?.('event', eventName, properties);
    } else {
      // Development logging
      console.log('Analytics:', eventName, properties);
    }
  };

  const trackPageView = (page: string) => {
    trackEvent('page_view', { page });
  };

  const trackPerformance = (metric: string, value: number) => {
    trackEvent('performance', { metric, value });
  };

  return { trackEvent, trackPageView, trackPerformance };
}
```

### 2. Error Tracking

#### Error Boundary
```typescript
// components/ErrorBoundary.tsx
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error?: Error }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Application error:', error, errorInfo);
    
    // Send to error tracking service
    if (import.meta.env.PROD) {
      // Sentry, LogRocket, etc.
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <button 
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary text-white rounded"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

---

## 🚀 Deployment & Build

### 1. Build Optimization

#### Production Build Configuration
```typescript
// vite.config.ts
export default defineConfig({
  build: {
    target: 'esnext',
    minify: 'terser',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          query: ['@tanstack/react-query'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
  define: {
    __DEV__: JSON.stringify(import.meta.env.DEV),
  },
});
```

### 2. Environment Configuration

#### Environment Variables
```typescript
// config/environment.ts
export const environment = {
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
  VITE_APP_VERSION: import.meta.env.VITE_APP_VERSION || '1.0.0',
  isDevelopment: import.meta.env.DEV,
  isProduction: import.meta.env.PROD,
};
```

### 3. Bundle Analysis

#### Bundle Analyzer
```bash
# Analyze bundle size
npm run build
npm run build:analyze

# Check for large bundles
npx vite-bundle-analyzer dist
```

---

## 🎯 Best Practices

### 1. Code Organization

#### Feature-Based Structure
```
src/features/
├── auth/
│   ├── components/
│   ├── hooks/
│   └── types/
├── communities/
│   ├── components/
│   ├── hooks/
│   └── types/
└── messages/
    ├── components/
    ├── hooks/
    └── types/
```

### 2. Performance Guidelines

#### Component Optimization Rules
- Use `React.memo` for expensive components
- Implement proper dependency arrays in `useEffect`
- Avoid inline functions in render props
- Use `useCallback` and `useMemo` appropriately

#### Example:
```typescript
// Optimized component
const OptimizedComponent = React.memo(({ data, onUpdate }) => {
  const handleClick = useCallback((item) => {
    onUpdate(item);
  }, [onUpdate]);

  const processedData = useMemo(() => {
    return data.map(item => ({ ...item, processed: true }));
  }, [data]);

  return (
    <div>
      {processedData.map(item => (
        <Item key={item.id} item={item} onClick={handleClick} />
      ))}
    </div>
  );
});
```

### 3. Security Best Practices

#### Frontend Security
- Sanitize all user inputs
- Validate data on both client and server
- Use HTTPS in production
- Implement proper authentication flows
- Secure sensitive data in environment variables

---

This frontend architecture provides a solid foundation for building a high-performance, scalable, and maintainable React application with modern best practices and optimization strategies.
