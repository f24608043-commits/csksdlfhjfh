# WorkHive - Complete Architecture Documentation

## 🏗️ Overview

WorkHive is a modern, high-performance collaboration platform built with React, TypeScript, and Supabase. This document provides a comprehensive overview of both frontend and backend architecture.

---

## 🎨 Frontend Architecture

### Technology Stack
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS with custom design system
- **State Management**: TanStack Query (React Query)
- **Routing**: React Router v6
- **UI Components**: Custom component library with shadcn/ui
- **Icons**: Lucide React
- **Performance**: Lazy loading, code splitting, caching strategies

### Project Structure
```
src/
├── components/          # Reusable UI components
│   ├── layout/         # Layout components (AppShell, TopBar)
│   ├── Avatar.tsx      # User avatar component
│   ├── AuthProvider.tsx # Authentication context
│   └── ProtectedRoute.tsx # Route protection
├── pages/               # Page components (lazy loaded)
│   ├── Dashboard.tsx   # Main dashboard
│   ├── Explore.tsx     # Community discovery
│   ├── MessagesList.tsx # DM conversations
│   ├── ProfileEdit.tsx # Profile management
│   └── ...
├── utils/               # Utility functions
│   ├── performance.ts   # Performance optimization
│   └── ...
├── types/               # TypeScript type definitions
│   └── index.ts
├── integrations/        # External service integrations
│   └── supabase/
│       └── client.ts   # Supabase client configuration
└── App.tsx             # Main application entry point
```

### Component Architecture

#### 1. Layout System
- **AppShell**: Main layout wrapper with Instagram-style sidebar
- **TopBar**: Navigation header with search and notifications
- **ProtectedRoute**: Authentication wrapper for protected routes

#### 2. Performance Optimizations
```typescript
// Lazy loading for all pages
const DashboardPage = lazy(() => import("@/pages/Dashboard"));

// Performance monitoring
PerformanceMonitor.startMeasure('component-render');
// ... component logic
PerformanceMonitor.endMeasure('component-render');

// Request caching with TTL
const data = await PerformanceOptimizer.getInstance().cachedRequest(
  'cache-key',
  () => fetchData(),
  300000 // 5 minutes TTL
);
```

#### 3. State Management Strategy
- **Server State**: TanStack Query for API data with caching
- **Client State**: React Context for authentication
- **Local State**: useState for component-specific data

#### 4. Design System
```css
/* Instagram-style layout system */
.app-layout {
  display: flex;
  justify-content: center;
  width: 100%;
}

.sidebar {
  width: 72px; /* Compact icon-based sidebar */
}

.main-content {
  flex: 1;
  max-width: 600px; /* Centered feed like Instagram */
}
```

### Performance Features

#### 1. Code Splitting
- All pages are lazy-loaded using React.lazy()
- Reduced initial bundle size
- Faster page load times

#### 2. Caching Strategy
- **API Caching**: 5-minute stale time, 10-minute garbage collection
- **Image Caching**: Optimized image URLs with caching
- **Request Debouncing**: Search inputs and scroll events

#### 3. Performance Monitoring
- Component render time tracking
- Automatic metrics logging in development
- Cache hit/miss statistics

#### 4. Responsive Design
- Mobile-first approach
- Bottom navigation on mobile (<768px)
- Compact sidebar on desktop (>768px)

---

## 🗄️ Backend Architecture

### Technology Stack
- **Database**: PostgreSQL (via Supabase)
- **Authentication**: Supabase Auth
- **Real-time**: Supabase Realtime
- **File Storage**: Supabase Storage
- **API**: RESTful endpoints via Supabase
- **Row Level Security**: Database-level permissions

### Database Schema

#### Core Tables
```sql
-- Users/Profiles
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  is_superadmin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Communities
CREATE TABLE communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  avatar_url TEXT,
  is_private BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Community Members
CREATE TABLE community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member', -- owner, admin, member
  joined_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, community_id)
);

-- Direct Messages
CREATE TABLE direct_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Community Messages
CREATE TABLE community_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  sent_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tasks
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'medium', -- low, medium, high, urgent
  status TEXT DEFAULT 'active', -- active, in_progress, done
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  deadline TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Notes
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'active',
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Security Architecture

#### 1. Authentication Flow
```typescript
// Supabase Auth integration
const { data: { session } } = await supabase.auth.getSession();
const { user } = useAuth();

// Row Level Security (RLS)
-- Only users can see their own messages
CREATE POLICY "Users can view their own messages" 
ON direct_messages FOR SELECT 
USING (auth.uid() = sender_id OR auth.uid() = recipient_id);
```

#### 2. Permission System
- **Super Admin**: Full system access
- **Community Owner**: Full community control
- **Community Admin**: Limited admin functions
- **Community Member**: Basic access
- **Public**: Read-only access to public communities

#### 3. Data Validation
- Database constraints for data integrity
- Input validation on frontend
- SQL injection prevention via parameterized queries

### API Architecture

#### 1. Supabase Client Configuration
```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);
```

#### 2. Real-time Features
- Live messaging updates
- Real-time notifications
- Community activity feeds

#### 3. File Storage
```typescript
// Avatar upload
const { data, error } = await supabase.storage
  .from('avatars')
  .upload(`${user.id}/${file.name}`, file);

// Public URL generation
const { data: { publicUrl } } = supabase.storage
  .from('avatars')
  .getPublicUrl(filePath);
```

---

## 🚀 Performance Optimization

### Frontend Optimizations

#### 1. Bundle Splitting
```javascript
// vite.config.js
export default {
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          query: ['@tanstack/react-query'],
        },
      },
    },
  },
};
```

#### 2. Image Optimization
```typescript
// Lazy loading images
const LazyImage = ({ src, alt, ...props }) => {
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
    <div ref={imgRef} {...props}>
      {isInView && (
        <img
          src={src}
          alt={alt}
          onLoad={() => setIsLoaded(true)}
          style={{ opacity: isLoaded ? 1 : 0 }}
        />
      )}
    </div>
  );
};
```

#### 3. Virtual Scrolling
```typescript
// For large lists (messages, tasks, etc.)
const VirtualList = ({ items, itemHeight, containerHeight }) => {
  const [scrollTop, setScrollTop] = useState(0);
  
  const visibleItems = PerformanceOptimizer.getInstance()
    .generateVisibleItems(items, scrollTop, containerHeight, itemHeight);
  
  return (
    <div
      style={{ height: containerHeight, overflow: 'auto' }}
      onScroll={(e) => setScrollTop(e.target.scrollTop)}
    >
      <div style={{ height: items.length * itemHeight, position: 'relative' }}>
        {visibleItems.items.map((item, index) => (
          <div
            key={visibleItems.startIndex + index}
            style={{
              position: 'absolute',
              top: (visibleItems.startIndex + index) * itemHeight,
              height: itemHeight,
              width: '100%',
            }}
          >
            {/* Render item */}
          </div>
        ))}
      </div>
    </div>
  );
};
```

### Backend Optimizations

#### 1. Database Indexing
```sql
-- Performance indexes
CREATE INDEX idx_communities_slug ON communities(slug);
CREATE INDEX idx_community_members_user_id ON community_members(user_id);
CREATE INDEX idx_direct_messages_recipient ON direct_messages(recipient_id, is_read);
CREATE INDEX idx_tasks_community_status ON tasks(community_id, status);
CREATE INDEX idx_notes_user_status ON notes(user_id, status);
```

#### 2. Query Optimization
```typescript
// Efficient data fetching with select
const { data: communities } = await supabase
  .from('community_members')
  .select(`
    communities!inner(
      id, name, slug, description, avatar_url
    )
  `)
  .eq('user_id', userId);

// Pagination for large datasets
const { data: messages } = await supabase
  .from('direct_messages')
  .select('*')
  .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
  .order('sent_at', { ascending: false })
  .range(0, 49); // First 50 messages
```

#### 3. Caching Strategy
- **Application Level**: React Query caching
- **Database Level**: Query result caching
- **CDN Level**: Static asset caching

---

## 🔧 Development Workflow

### 1. Local Development
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm run test

# Build for production
npm run build
```

### 2. Environment Configuration
```bash
# .env.local
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 3. Code Quality
- **ESLint**: Code linting and formatting
- **TypeScript**: Type safety
- **Prettier**: Code formatting
- **Husky**: Git hooks for pre-commit checks

---

## 📊 Monitoring & Analytics

### 1. Performance Monitoring
```typescript
// Performance metrics collection
const metrics = PerformanceMonitor.getAllMetrics();
console.log('Component render times:', metrics);

// Cache statistics
const cacheStats = PerformanceOptimizer.getInstance().getCacheStats();
console.log('Cache hit rates:', cacheStats);
```

### 2. Error Tracking
```typescript
// Global error boundary
class ErrorBoundary extends React.Component {
  componentDidCatch(error, errorInfo) {
    console.error('Application error:', error, errorInfo);
    // Send to error tracking service
  }
}
```

### 3. User Analytics
- Page view tracking
- User interaction monitoring
- Performance metrics collection

---

## 🔒 Security Best Practices

### 1. Frontend Security
- **Content Security Policy**: Prevent XSS attacks
- **Input Validation**: Sanitize all user inputs
- **Authentication**: Secure token handling

### 2. Backend Security
- **Row Level Security**: Database-level permissions
- **API Rate Limiting**: Prevent abuse
- **Data Encryption**: Sensitive data protection

### 3. Network Security
- **HTTPS**: All communications encrypted
- **CORS**: Cross-origin resource sharing
- **Environment Variables**: Secure configuration

---

## 🚀 Deployment Architecture

### 1. Frontend Deployment
```yaml
# Vercel deployment configuration
vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "installCommand": "npm install"
}
```

### 2. Backend Deployment
- **Supabase**: Managed PostgreSQL and services
- **CDN**: Static asset distribution
- **Monitoring**: Application performance tracking

### 3. CI/CD Pipeline
```yaml
# GitHub Actions workflow
name: Deploy
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - name: Install dependencies
        run: npm ci
      - name: Build
        run: npm run build
      - name: Deploy
        run: vercel --prod
```

---

## 📈 Scalability Considerations

### 1. Frontend Scaling
- **Code Splitting**: Reduce bundle size
- **Lazy Loading**: Load components on demand
- **CDN**: Global content distribution

### 2. Backend Scaling
- **Database Pooling**: Connection management
- **Caching**: Redis for frequently accessed data
- **Load Balancing**: Distribute traffic

### 3. Performance Budgets
- **Bundle Size**: < 1MB initial load
- **Time to Interactive**: < 3 seconds
- **Core Web Vitals**: Meet Google standards

---

## 🔮 Future Architecture Plans

### 1. Microservices Migration
- **Service Split**: Separate concerns
- **API Gateway**: Centralized routing
- **Event Sourcing**: Audit trail and replay

### 2. Advanced Features
- **AI Integration**: Smart recommendations
- **Real-time Collaboration**: Live editing
- **Mobile Apps**: Native applications

### 3. Performance Enhancements
- **Web Workers**: Background processing
- **Service Workers**: Offline functionality
- **Edge Computing**: Global performance

---

## 📚 Resources & Documentation

### 1. Technology Documentation
- [React Documentation](https://react.dev/)
- [Supabase Documentation](https://supabase.com/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Vite Documentation](https://vitejs.dev/)

### 2. Architecture Patterns
- [Microservices Architecture](https://microservices.io/)
- [Domain-Driven Design](https://dddcommunity.org/)
- [Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html)

### 3. Performance Guidelines
- [Web Performance](https://web.dev/performance/)
- [React Performance](https://react.dev/learn/render-and-commit)
- [Database Optimization](https://www.postgresql.org/docs/current/performance-tips.html)

---

## 🎯 Conclusion

WorkHive's architecture is designed for:
- **Performance**: Optimized loading and rendering
- **Scalability**: Built to grow with user base
- **Maintainability**: Clean, documented code
- **Security**: Multi-layered protection
- **User Experience**: Fast, intuitive interface

The combination of modern frontend technologies with a robust backend provides a solid foundation for a high-performance collaboration platform.
