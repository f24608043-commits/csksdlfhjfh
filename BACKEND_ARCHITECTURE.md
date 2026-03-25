# WorkHive Backend Architecture

## 🗄️ Database Architecture

### Technology Stack
- **Database**: PostgreSQL 15+ (via Supabase)
- **ORM**: Direct SQL with Supabase client
- **Migrations**: Supabase migration system
- **Real-time**: Supabase Realtime subscriptions
- **Authentication**: Supabase Auth with JWT
- **Storage**: Supabase Storage for files

### Database Schema Design

#### Core Entity Relationships
```
profiles (users)
├── community_members (many-to-many)
│   └── communities
├── direct_messages (sent/received)
├── notes (personal tasks)
└── tasks (assigned/created)

communities
├── community_members (membership)
├── community_messages (chat)
├── tasks (work items)
└── settings (configuration)
```

### Detailed Table Structures

#### 1. Users & Authentication
```sql
-- User profiles with extended metadata
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  bio TEXT,
  avatar_url TEXT,
  is_superadmin BOOLEAN DEFAULT FALSE,
  email TEXT UNIQUE, -- From auth.users
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Supabase Auth integration
ALTER TABLE profiles 
ADD CONSTRAINT fk_auth_user 
FOREIGN KEY (email) REFERENCES auth.users(email);

-- Indexes for performance
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_profiles_email ON profiles(email);
```

#### 2. Communities System
```sql
-- Communities with privacy controls
CREATE TABLE communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  avatar_url TEXT,
  is_private BOOLEAN DEFAULT FALSE,
  invite_code TEXT UNIQUE, -- For private communities
  max_members INTEGER DEFAULT 1000,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Community membership with roles
CREATE TABLE community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member',
  joined_at TIMESTAMP DEFAULT NOW(),
  invited_by UUID REFERENCES profiles(id),
  UNIQUE(user_id, community_id)
);

-- Role hierarchy: owner > admin > moderator > member
CREATE TYPE community_role AS ENUM ('owner', 'admin', 'moderator', 'member');
ALTER TABLE community_members ALTER COLUMN role TYPE community_role;
```

#### 3. Messaging System
```sql
-- Direct messages between users
CREATE TABLE direct_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text', -- text, image, file
  attachment_url TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  is_deleted BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  edited_at TIMESTAMP
);

-- Community chat messages
CREATE TABLE community_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  message_type TEXT DEFAULT 'text',
  attachment_url TEXT,
  is_deleted BOOLEAN DEFAULT FALSE,
  sent_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  edited_at TIMESTAMP
);

-- Message reactions
CREATE TABLE message_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES community_messages(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  reaction TEXT NOT NULL, -- emoji
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(message_id, user_id, reaction)
);
```

#### 4. Tasks & Project Management
```sql
-- Tasks within communities
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'active',
  assigned_to UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  deadline TIMESTAMP,
  completed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Task comments and updates
CREATE TABLE task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Task attachments
CREATE TABLE task_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  file_type TEXT,
  uploaded_at TIMESTAMP DEFAULT NOW()
);
```

#### 5. Notes & Personal Organization
```sql
-- Personal notes and tasks
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT,
  priority TEXT DEFAULT 'medium',
  status TEXT DEFAULT 'active',
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  task_id UUID REFERENCES tasks(id) ON DELETE SET NULL,
  parent_note_id UUID REFERENCES notes(id) ON DELETE CASCADE,
  tags TEXT[], -- Array of tags
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Note attachments
CREATE TABLE note_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  note_id UUID REFERENCES notes(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  uploaded_at TIMESTAMP DEFAULT NOW()
);
```

#### 6. Notifications System
```sql
-- User notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL, -- message, task, community, system
  title TEXT NOT NULL,
  content TEXT,
  related_id UUID, -- Reference to related entity
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Notification preferences
CREATE TABLE notification_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, notification_type)
);
```

### Security Architecture

#### 1. Row Level Security (RLS)
```sql
-- Enable RLS on all user-facing tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE direct_messages ENABLE ROW LEVEL SECURITY;
-- ... enable on all tables

-- Users can only see their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid()::text = email);

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid()::text = email);

-- Community access based on membership
CREATE POLICY "Community members can view community" ON communities
  FOR SELECT USING (
    id IN (
      SELECT community_id FROM community_members 
      WHERE user_id = auth.uid()
    ) OR is_private = false
  );

-- Message access policies
CREATE POLICY "Users can view their direct messages" ON direct_messages
  FOR SELECT USING (
    sender_id = auth.uid() OR recipient_id = auth.uid()
  );

CREATE POLICY "Users can send messages" ON direct_messages
  FOR INSERT WITH CHECK (sender_id = auth.uid());

-- Task access based on community membership
CREATE POLICY "Community members can view tasks" ON tasks
  FOR SELECT USING (
    community_id IN (
      SELECT community_id FROM community_members 
      WHERE user_id = auth.uid()
    )
  );
```

#### 2. Database Functions
```sql
-- Helper function to check community membership
CREATE OR REPLACE FUNCTION is_community_member(
  user_uuid UUID, 
  community_uuid UUID
) RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM community_members 
    WHERE user_id = user_uuid 
    AND community_id = community_uuid
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to generate unique community slugs
CREATE OR REPLACE FUNCTION generate_unique_slug(
  community_name TEXT
) RETURNS TEXT AS $$
DECLARE
  base_slug TEXT;
  final_slug TEXT;
  counter INTEGER := 1;
BEGIN
  base_slug := lower(regexp_replace(community_name, '[^a-zA-Z0-9]', '-', 'g'));
  base_slug := regexp_replace(base_slug, '-+', '-', 'g');
  base_slug := trim(both '-' from base_slug);
  
  final_slug := base_slug;
  
  WHILE EXISTS (SELECT 1 FROM communities WHERE slug = final_slug) LOOP
    final_slug := base_slug || '-' || counter;
    counter := counter + 1;
  END LOOP;
  
  RETURN final_slug;
END;
$$ LANGUAGE plpgsql;

-- Trigger for automatic slug generation
CREATE OR REPLACE FUNCTION set_community_slug()
RETURNS TRIGGER AS $$
BEGIN
  NEW.slug := generate_unique_slug(NEW.name);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_community_slug_trigger
  BEFORE INSERT ON communities
  FOR EACH ROW
  EXECUTE FUNCTION set_community_slug();
```

#### 3. Database Triggers
```sql
-- Update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to relevant tables
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_communities_updated_at
  BEFORE UPDATE ON communities
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Message read status updates
CREATE OR REPLACE FUNCTION mark_message_read()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE direct_messages 
  SET is_read = TRUE 
  WHERE recipient_id = auth.uid() 
  AND sender_id = NEW.recipient_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Notification creation for new messages
CREATE OR REPLACE FUNCTION create_message_notification()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO notifications (user_id, type, title, content, related_id)
  VALUES (
    NEW.recipient_id, 
    'message', 
    'New Message', 
    'You have a new message from ' || (
      SELECT display_name FROM profiles WHERE id = NEW.sender_id
    ),
    NEW.id
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER create_message_notification_trigger
  AFTER INSERT ON direct_messages
  FOR EACH ROW
  EXECUTE FUNCTION create_message_notification();
```

### API Architecture

#### 1. Supabase Client Configuration
```typescript
// lib/supabase.ts
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
  db: {
    schema: 'public',
  },
  global: {
    headers: {
      'x-application-name': 'workhive',
    },
  },
});

// Service role client for admin operations
export const supabaseAdmin = createClient(
  supabaseUrl,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);
```

#### 2. Data Access Layer
```typescript
// lib/data-access.ts
export class DataAccessService {
  // Profile operations
  static async getProfile(userId: string) {
    return await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
  }

  static async updateProfile(userId: string, updates: Partial<Profile>) {
    return await supabase
      .from('profiles')
      .update(updates)
      .eq('id', userId);
  }

  // Community operations
  static async getUserCommunities(userId: string) {
    return await supabase
      .from('community_members')
      .select(`
        communities!inner(
          id, name, slug, description, avatar_url, is_private
        )
      `)
      .eq('user_id', userId);
  }

  static async joinCommunity(userId: string, communityId: string, role = 'member') {
    return await supabase
      .from('community_members')
      .insert({
        user_id: userId,
        community_id: communityId,
        role,
      });
  }

  // Message operations
  static async getDirectMessages(userId: string, otherUserId: string, limit = 50) {
    return await supabase
      .from('direct_messages')
      .select('*')
      .or(`(sender_id.eq.${userId},recipient_id.eq.${otherUserId}),(sender_id.eq.${otherUserId},recipient_id.eq.${userId})`)
      .order('sent_at', { ascending: false })
      .limit(limit);
  }

  static async sendMessage(senderId: string, recipientId: string, content: string) {
    return await supabase
      .from('direct_messages')
      .insert({
        sender_id: senderId,
        recipient_id: recipientId,
        content,
      })
      .select()
      .single();
  }

  // Task operations
  static async getCommunityTasks(communityId: string, status?: string) {
    let query = supabase
      .from('tasks')
      .select(`
        *,
        assigned_to:profiles(id, display_name, avatar_url),
        created_by:profiles(id, display_name)
      `)
      .eq('community_id', communityId);

    if (status) {
      query = query.eq('status', status);
    }

    return await query.order('created_at', { ascending: false });
  }

  static async createTask(taskData: Omit<Task, 'id' | 'created_at' | 'updated_at'>) {
    return await supabase
      .from('tasks')
      .insert(taskData)
      .select()
      .single();
  }
}
```

#### 3. Real-time Subscriptions
```typescript
// lib/realtime.ts
export class RealtimeService {
  private subscriptions: Map<string, any> = new Map();

  // Subscribe to direct messages
  static subscribeToMessages(userId: string, callback: (message: any) => void) {
    return supabase
      .channel(`messages:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'direct_messages',
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => callback(payload.new)
      )
      .subscribe();
  }

  // Subscribe to community messages
  static subscribeToCommunityMessages(
    communityId: string, 
    callback: (message: any) => void
  ) {
    return supabase
      .channel(`community:${communityId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'community_messages',
          filter: `community_id=eq.${communityId}`,
        },
        (payload) => callback(payload.new)
      )
      .subscribe();
  }

  // Subscribe to notifications
  static subscribeToNotifications(userId: string, callback: (notification: any) => void) {
    return supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => callback(payload.new)
      )
      .subscribe();
  }

  // Unsubscribe from channel
  static unsubscribe(channelName: string) {
    supabase.removeChannel(channelName);
  }
}
```

### Performance Optimization

#### 1. Database Indexing Strategy
```sql
-- Primary indexes (created by default)
-- All primary keys automatically indexed

-- Foreign key indexes
CREATE INDEX idx_community_members_user_id ON community_members(user_id);
CREATE INDEX idx_community_members_community_id ON community_members(community_id);
CREATE INDEX idx_direct_messages_sender_id ON direct_messages(sender_id);
CREATE INDEX idx_direct_messages_recipient_id ON direct_messages(recipient_id);
CREATE INDEX idx_community_messages_community_id ON community_messages(community_id);
CREATE INDEX idx_tasks_community_id ON tasks(community_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_notes_user_id ON notes(user_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);

-- Composite indexes for common queries
CREATE INDEX idx_direct_messages_conversation ON direct_messages(sender_id, recipient_id, sent_at);
CREATE INDEX idx_community_messages_timeline ON community_messages(community_id, sent_at);
CREATE INDEX idx_tasks_status_priority ON tasks(status, priority, deadline);
CREATE INDEX idx_notes_status_priority ON notes(status, priority, updated_at);

-- Full-text search indexes
CREATE INDEX idx_communities_search ON communities USING gin(to_tsvector('english', name || ' ' || description));
CREATE INDEX idx_profiles_search ON profiles USING gin(to_tsvector('english', display_name || ' ' || bio));

-- Partial indexes for better performance
CREATE INDEX idx_unread_messages ON direct_messages(recipient_id, is_read) WHERE is_read = false;
CREATE INDEX idx_active_tasks ON tasks(status, community_id) WHERE status != 'done';
CREATE INDEX idx_unread_notifications ON notifications(user_id, is_read) WHERE is_read = false;
```

#### 2. Query Optimization
```typescript
// Optimized data fetching with specific selects
class OptimizedQueries {
  // Get user's communities with member count
  static async getUserCommunitiesWithStats(userId: string) {
    return await supabase
      .from('community_members')
      .select(`
        communities!inner(
          id, name, slug, description, avatar_url, is_private,
          community_members(count)
        )
      `)
      .eq('user_id', userId);
  }

  // Get conversation with last message
  static async getConversation(userId: string, otherUserId: string) {
    return await supabase
      .from('direct_messages')
      .select('*')
      .or(`(sender_id.eq.${userId},recipient_id.eq.${otherUserId}),(sender_id.eq.${otherUserId},recipient_id.eq.${userId})`)
      .order('sent_at', { ascending: false })
      .limit(1)
      .single();
  }

  // Get paginated tasks
  static async getTasksPaginated(
    communityId: string, 
    page = 1, 
    limit = 20,
    status?: string
  ) {
    let query = supabase
      .from('tasks')
      .select(`
        *,
        assigned_to:profiles(id, display_name, avatar_url)
      `)
      .eq('community_id', communityId);

    if (status) {
      query = query.eq('status', status);
    }

    return await query
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1);
  }

  // Search communities efficiently
  static async searchCommunities(query: string, userId: string) {
    return await supabase
      .from('communities')
      .select(`
        id, name, slug, description, avatar_url, is_private,
        community_members!inner(count)
      `)
      .textSearch('name', query)
      .or('is_private.eq.false,community_members.user_id.eq.' + userId);
  }
}
```

#### 3. Caching Strategy
```typescript
// lib/cache.ts
export class CacheService {
  private static cache = new Map<string, { data: any; expiry: number }>();

  static set(key: string, data: any, ttlMs = 300000) { // 5 minutes default
    this.cache.set(key, {
      data,
      expiry: Date.now() + ttlMs,
    });
  }

  static get(key: string) {
    const cached = this.cache.get(key);
    if (!cached) return null;

    if (Date.now() > cached.expiry) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  static clear() {
    this.cache.clear();
  }

  static delete(key: string) {
    this.cache.delete(key);
  }
}

// Usage in data access
export class CachedDataAccess {
  static async getUserProfile(userId: string) {
    const cacheKey = `profile:${userId}`;
    let profile = CacheService.get(cacheKey);

    if (!profile) {
      const { data } = await DataAccessService.getProfile(userId);
      profile = data;
      CacheService.set(cacheKey, profile, 600000); // 10 minutes
    }

    return profile;
  }
}
```

### Monitoring & Analytics

#### 1. Database Monitoring
```sql
-- Performance monitoring view
CREATE VIEW performance_stats AS
SELECT 
  schemaname,
  tablename,
  attname,
  n_distinct,
  correlation
FROM pg_stats 
WHERE schemaname = 'public';

-- Slow query logging
CREATE TABLE slow_queries (
  id SERIAL PRIMARY KEY,
  query TEXT,
  execution_time INTEGER,
  executed_at TIMESTAMP DEFAULT NOW()
);

-- Log slow queries (trigger function)
CREATE OR REPLACE FUNCTION log_slow_queries()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.execution_time > 1000 THEN -- Log queries over 1 second
    INSERT INTO slow_queries (query, execution_time)
    VALUES (NEW.query, NEW.execution_time);
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

#### 2. Application Metrics
```typescript
// lib/metrics.ts
export class MetricsService {
  private static metrics = {
    queries: 0,
    cacheHits: 0,
    cacheMisses: 0,
    errors: 0,
  };

  static incrementQuery() {
    this.metrics.queries++;
  }

  static incrementCacheHit() {
    this.metrics.cacheHits++;
  }

  static incrementCacheMiss() {
    this.metrics.cacheMisses++;
  }

  static incrementError() {
    this.metrics.errors++;
  }

  static getMetrics() {
    return {
      ...this.metrics,
      cacheHitRate: this.metrics.cacheHits / (this.metrics.cacheHits + this.metrics.cacheMisses) || 0,
    };
  }

  static reset() {
    this.metrics = {
      queries: 0,
      cacheHits: 0,
      cacheMisses: 0,
      errors: 0,
    };
  }
}

// Wrap data access calls with metrics
export function withMetrics<T>(operation: () => Promise<T>): Promise<T> {
  MetricsService.incrementQuery();
  
  return operation()
    .catch((error) => {
      MetricsService.incrementError();
      throw error;
    });
}
```

### Backup & Recovery

#### 1. Database Backup Strategy
```sql
-- Automated backup configuration
-- Supabase handles automated backups:
-- - Daily point-in-time recovery (PITR)
-- - Weekly full backups
-- - 30-day retention

-- Manual backup export
pg_dump -h db.supabase.co -U postgres -d postgres > backup.sql

-- Restore from backup
psql -h db.supabase.co -U postgres -d postgres < backup.sql
```

#### 2. Data Migration Scripts
```typescript
// scripts/migrate.ts
export class MigrationService {
  static async migrateUserAvatars() {
    // Migrate avatar URLs from old format to new storage
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, avatar_url')
      .not('avatar_url', 'is', null);

    for (const profile of profiles || []) {
      if (profile.avatar_url.startsWith('old-format')) {
        const newUrl = await this.convertAvatarUrl(profile.avatar_url);
        await supabase
          .from('profiles')
          .update({ avatar_url: newUrl })
          .eq('id', profile.id);
      }
    }
  }

  static async cleanupDeletedContent() {
    // Soft delete cleanup (run monthly)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    await supabase
      .from('direct_messages')
      .delete()
      .eq('is_deleted', true)
      .lt('updated_at', thirtyDaysAgo.toISOString());
  }
}
```

---

## 🔧 Development & Deployment

### 1. Local Development Setup
```bash
# Install Supabase CLI
npm install -g supabase

# Start local Supabase
supabase start

# Run migrations
supabase db push

# Seed data
supabase db seed
```

### 2. Environment Configuration
```bash
# .env.local
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
```

### 3. Database Migrations
```sql
-- migrations/001_initial_schema.sql
-- Initial database schema

-- migrations/002_add_notifications.sql
-- Add notifications system

-- migrations/003_optimize_indexes.sql
-- Add performance indexes
```

---

## 📊 Performance Benchmarks

### 1. Query Performance
```sql
-- Analyze query performance
EXPLAIN ANALYZE 
SELECT * FROM direct_messages 
WHERE recipient_id = $1 
ORDER BY sent_at DESC 
LIMIT 50;

-- Expected: < 10ms with proper indexes
```

### 2. Connection Pooling
```typescript
// Connection pool configuration
const poolConfig = {
  min: 2,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};
```

### 3. Cache Performance
- **Hit Rate**: Target > 80%
- **Memory Usage**: < 100MB for application cache
- **TTL Strategy**: 5-60 minutes based on data volatility

---

## 🔒 Security Best Practices

### 1. Database Security
- **Row Level Security**: Enabled on all user tables
- **Least Privilege**: Minimal permissions for anon key
- **Service Role**: Only for server-side operations
- **Audit Logging**: Track all data modifications

### 2. API Security
- **JWT Validation**: Verify tokens on each request
- **Rate Limiting**: Prevent API abuse
- **Input Sanitization**: Prevent SQL injection
- **Data Validation**: Type checking and constraints

### 3. Data Protection
- **Encryption**: All data encrypted at rest
- **Backups**: Encrypted backup storage
- **Access Logs**: Monitor data access patterns
- **Compliance**: GDPR/CCPA data handling

---

This backend architecture provides a scalable, secure, and performant foundation for the WorkHive platform, with proper separation of concerns, comprehensive security measures, and optimization strategies.
