import React from 'react';

// Performance optimization utilities

export class PerformanceOptimizer {
  private static instance: PerformanceOptimizer;
  private imageCache = new Map<string, string>();
  private requestCache = new Map<string, { data: any; timestamp: number; ttl: number }>();

  static getInstance(): PerformanceOptimizer {
    if (!PerformanceOptimizer.instance) {
      PerformanceOptimizer.instance = new PerformanceOptimizer();
    }
    return PerformanceOptimizer.instance;
  }

  // Image optimization and caching
  async optimizeImage(url: string, maxWidth = 800, quality = 80): Promise<string> {
    if (this.imageCache.has(url)) {
      return this.imageCache.get(url)!;
    }

    try {
      // Create optimized image URL (you can integrate with image optimization service)
      const optimizedUrl = `${url}?w=${maxWidth}&q=${quality}`;
      this.imageCache.set(url, optimizedUrl);
      return optimizedUrl;
    } catch (error) {
      console.error('Image optimization failed:', error);
      return url;
    }
  }

  // Request caching with TTL
  async cachedRequest<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttl: number = 300000 // 5 minutes default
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
      if (cached) {
        // Return stale data if network request fails
        return cached.data;
      }
      throw error;
    }
  }

  // Debounce function for search inputs
  debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: ReturnType<typeof setTimeout>;
    return (...args: Parameters<T>) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  }

  // Throttle function for scroll events
  throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean;
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args);
        inThrottle = true;
        setTimeout(() => (inThrottle = false), limit);
      }
    };
  }

  // Intersection Observer for lazy loading
  createIntersectionObserver(
    callback: (entries: IntersectionObserverEntry[]) => void,
    options: IntersectionObserverInit = { threshold: 0.1 }
  ): IntersectionObserver {
    return new IntersectionObserver(callback, options);
  }

  // Virtual scrolling for large lists
  generateVisibleItems<T>(
    items: T[],
    scrollTop: number,
    containerHeight: number,
    itemHeight: number
  ): { items: T[]; startIndex: number; endIndex: number } {
    const startIndex = Math.floor(scrollTop / itemHeight);
    const endIndex = Math.min(
      startIndex + Math.ceil(containerHeight / itemHeight) + 1,
      items.length - 1
    );
    
    return {
      items: items.slice(startIndex, endIndex + 1),
      startIndex,
      endIndex
    };
  }

  // Clear caches
  clearCache(): void {
    this.imageCache.clear();
    this.requestCache.clear();
  }

  // Get cache statistics
  getCacheStats(): { imageCacheSize: number; requestCacheSize: number } {
    return {
      imageCacheSize: this.imageCache.size,
      requestCacheSize: this.requestCache.size
    };
  }
}

// Performance monitoring
export class PerformanceMonitor {
  private static metrics: Map<string, number[]> = new Map();

  static startMeasure(name: string): void {
    performance.mark(`${name}-start`);
  }

  static endMeasure(name: string): number {
    performance.mark(`${name}-end`);
    performance.measure(name, `${name}-start`, `${name}-end`);
    
    const measure = performance.getEntriesByName(name, 'measure')[0];
    const duration = measure.duration;
    
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push(duration);
    
    // Keep only last 10 measurements
    const measurements = this.metrics.get(name)!;
    if (measurements.length > 10) {
      measurements.shift();
    }
    
    return duration;
  }

  static getAverageTime(name: string): number {
    const measurements = this.metrics.get(name);
    if (!measurements || measurements.length === 0) return 0;
    
    return measurements.reduce((sum, time) => sum + time, 0) / measurements.length;
  }

  static getAllMetrics(): Record<string, { average: number; count: number }> {
    const result: Record<string, { average: number; count: number }> = {};
    
    this.metrics.forEach((measurements, name) => {
      result[name] = {
        average: this.getAverageTime(name),
        count: measurements.length
      };
    });
    
    return result;
  }
}

// React hooks for performance
export const usePerformanceMonitor = (componentName: string) => {
  React.useEffect(() => {
    PerformanceMonitor.startMeasure(`${componentName}-render`);
    
    return () => {
      PerformanceMonitor.endMeasure(`${componentName}-render`);
    };
  });
};

export const useDebounce = <T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T => {
  const debouncedCallback = React.useCallback(
    PerformanceOptimizer.getInstance().debounce(callback, delay),
    [callback, delay]
  );
  
  return debouncedCallback as T;
};

export const useThrottle = <T extends (...args: any[]) => any>(
  callback: T,
  limit: number
): T => {
  const throttledCallback = React.useCallback(
    PerformanceOptimizer.getInstance().throttle(callback, limit),
    [callback, limit]
  );
  
  return throttledCallback as T;
};
