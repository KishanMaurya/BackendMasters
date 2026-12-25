import type { Term } from '../term';

export const PERFORMANCE: readonly Term[] = [
  {
    slug: 'latency',
    name: 'Latency',
    aka: 'response time',
    definition: 'How long one request takes, from sending it to getting the answer.',
    example:
      'A checkout takes 180 ms: 20 ms on the network, 30 ms in your code and 130 ms waiting for a query. Only the query is worth optimising.',
    related: ['throughput', 'percentile', 'bottleneck'],
    link: { label: 'Watch it change in the lab', href: '/lab' },
  },
  {
    slug: 'throughput',
    name: 'Throughput',
    aka: 'requests per second, RPS, QPS',
    definition: 'How much work a system finishes in a period, such as requests per second.',
    example:
      'A server with 20 workers, each busy for 100 ms per request, can finish 200 requests a second. Past that, requests queue and latency climbs.',
    related: ['latency', 'bottleneck', 'backpressure'],
  },
  {
    slug: 'percentile',
    name: 'Percentile',
    aka: 'p50, p95, p99, tail latency',
    definition:
      'The value that a given share of requests stay under. At a p99 of 800 ms, 99% of requests take 800 ms or less.',
    example:
      'The average is 60 ms, but p99 is 2 seconds. A page that makes 50 calls will often hit a slow one, so many users see the 2 seconds.',
    related: ['latency', 'slo'],
    link: { label: 'Calculate one in the playground', href: '/playground#percentile' },
  },
  {
    slug: 'bottleneck',
    name: 'Bottleneck',
    definition:
      'The part of a system that runs out first and limits everything else. Improving any other part changes nothing.',
    example:
      'Doubling the web servers doesn’t help when all of them wait for one database at 100% CPU.',
    related: ['throughput', 'connection-pool', 'horizontal-scaling'],
    link: { label: 'Find one in the lab', href: '/lab#url-shortener' },
  },
  {
    slug: 'horizontal-scaling',
    name: 'Horizontal scaling',
    aka: 'scaling out',
    definition: 'Adding more machines to share the work.',
    example:
      'Going from three API servers to six behind a load balancer. It works because sessions live in Redis, so any server can answer any request.',
    related: ['vertical-scaling', 'load-balancing', 'stateless'],
  },
  {
    slug: 'vertical-scaling',
    name: 'Vertical scaling',
    aka: 'scaling up',
    definition:
      'Moving to a bigger machine. It’s simple and needs no code changes, but there’s a largest machine, and it’s still only one.',
    example:
      'Moving a database from 8 GB to 32 GB of memory, so that the busiest tables fit in memory again.',
    related: ['horizontal-scaling', 'single-point-of-failure'],
  },
  {
    slug: 'stateless',
    name: 'Stateless service',
    definition:
      'A service that keeps nothing between requests, so any copy can handle any request and copies can come and go.',
    example:
      'Uploaded files go to S3 and sessions to Redis. Restarting a server in the middle of the day loses nothing.',
    related: ['horizontal-scaling', 'load-balancing'],
  },
  {
    slug: 'load-balancing',
    name: 'Load balancing',
    definition:
      'Spreading requests across several servers, and leaving out the ones that aren’t healthy.',
    example:
      'Least connections sends a new request to the server with the fewest in progress, so one that’s stuck on slow requests gets less new work.',
    related: ['health-check', 'horizontal-scaling', 'consistent-hashing'],
    article: 'how-load-balancers-distribute-traffic',
  },
  {
    slug: 'caching',
    name: 'Caching',
    aka: 'cache hit, cache miss, hit ratio, TTL',
    definition:
      'Keeping a copy of a result somewhere faster, so the next request doesn’t have to compute or fetch it again.',
    example:
      'With 90% of product pages served from Redis, 1,000 requests a second become 100 database queries. If the hit ratio drops to 80%, that doubles to 200.',
    related: ['cache-stampede', 'hot-key', 'cdn'],
    link: { label: 'Add a cache in the lab', href: '/lab#url-shortener' },
  },
  {
    slug: 'cache-stampede',
    name: 'Cache stampede',
    aka: 'thundering herd, dogpile',
    definition:
      'Many requests missing the same cache entry at once and all going to the database to rebuild it.',
    example:
      'The home page is cached for 60 seconds. When it expires, 500 requests run the same slow query together. Letting one rebuild it while the rest wait fixes this.',
    related: ['caching', 'hot-key', 'jitter'],
    article: 'cache-stampede-explained',
    link: { label: 'Reproduce one in the playground', href: '/playground#cache-stampede' },
  },
  {
    slug: 'hot-key',
    name: 'Hot key',
    aka: 'hot partition, hot spot',
    definition:
      'One key that gets far more traffic than the rest, overloading the single machine that holds it.',
    example:
      'Data is sharded by user, and one celebrity has 50 million followers. Their shard is at its limit while the others are idle.',
    related: ['sharding', 'caching', 'consistent-hashing'],
  },
  {
    slug: 'cdn',
    name: 'CDN',
    aka: 'content delivery network, edge cache',
    definition:
      'Servers around the world that keep copies of your content close to users, so most requests never reach your own servers.',
    example:
      'A video thumbnail stored in Mumbai is served to a viewer in Pune in 10 ms, rather than 200 ms from Virginia.',
    related: ['caching', 'latency'],
    link: { label: 'Put one in front, in the lab', href: '/lab#news-feed' },
  },
];
