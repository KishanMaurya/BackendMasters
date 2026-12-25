import type { TopicQuestions } from '../question';

export const SYSTEM_DESIGN: TopicQuestions = {
  junior: [
    {
      id: 'scale-up-out',
      ask: 'What’s the difference between scaling up and scaling out?',
      answer: 'Up is a bigger machine, and out is more machines',
      wrong: [
        'Up is more machines, and out is a bigger machine',
        'Up adds servers, and out adds databases',
        'Up is for reads, and out is for writes',
      ],
      why: 'Scaling up is simpler, but has a limit and leaves one machine that can fail. Scaling out needs a load balancer, and servers that don’t keep state.',
    },
    {
      id: 'cdn',
      ask: 'What does a CDN do?',
      answer: 'Serves content from a place near the user',
      wrong: [
        'Spreads requests evenly over your own servers',
        'Stores the only copy of your images',
        'Turns domain names into addresses',
      ],
      why: 'Distance costs time that a faster server can’t win back. It also takes load off your servers, because most requests for images and scripts never reach them.',
    },
    {
      id: 'stateless',
      ask: 'Why keep web servers stateless?',
      answer: 'So any server can handle any request',
      wrong: [
        'So they never need restarting',
        'So they don’t use any memory',
        'So users never have to sign in',
      ],
      why: 'You can then add or lose servers freely. Sessions and uploads go somewhere shared, such as Redis and object storage.',
    },
    {
      id: 'p99',
      ask: 'What does a p99 latency of 800 ms mean?',
      answer: 'One request in 100 takes longer than 800 ms',
      wrong: [
        '99 requests in 100 take longer than 800 ms',
        'The average request takes 800 ms',
        'The slowest request took 800 ms',
      ],
      why: 'Averages hide slow requests. A page that makes 50 calls will hit a one-in-100 delay about 40% of the time, so many users see it.',
    },
  ],
  mid: [
    {
      id: 'requests-per-second',
      ask: 'Roughly how many requests a second is 100 million a day, on average?',
      answer: '1,200',
      wrong: ['120', '12,000', '100,000'],
      why: 'A day has 86,400 seconds, so call it 100,000 and get 1,000, then adjust. Plan for a peak of several times the average.',
    },
    {
      id: 'queue-buffer',
      ask: 'What does a queue between an API and its workers protect you from?',
      answer: 'Short spikes that are more than the workers can handle',
      wrong: [
        'Workers that are always slower than the traffic',
        'The same message being handled twice',
        'Clients that send invalid requests',
      ],
      why: 'The backlog drains once the spike has passed. If workers are always too slow, the queue only grows, and you need more of them.',
    },
    {
      id: 'fanout-on-write',
      ask: 'When is building every follower’s feed at posting time a poor choice?',
      answer: 'When the author has millions of followers',
      wrong: [
        'When people read their feeds far more than they post',
        'When feeds have to load quickly',
        'When most authors have few followers',
      ],
      why: 'One post becomes millions of writes. Most designs mix the two: build feeds on write for ordinary authors, and add famous ones when the feed is read.',
    },
  ],
  senior: [
    {
      id: 'serial-availability',
      ask: 'A request needs two services, each up 99.9% of the time. How available is it?',
      answer: 'About 99.8%',
      wrong: ['99.9%', '99.99%', 'About 99%'],
      why: 'If they fail independently, multiply them: 0.999 × 0.999. Every dependency you can’t do without lowers it, so ask which ones you could live without for a while.',
    },
    {
      id: 'retry-storm',
      ask: 'A service starts failing, and every layer above it retries three times. What’s the danger?',
      answer: 'The retries multiply the load and keep it down',
      wrong: [
        'The retries fill the client’s disk with logs',
        'The service answers the retries before new requests',
        'The failure is hidden, so nothing recovers',
      ],
      why: 'Three layers of three attempts turn one request into 27. Retry in one place, with backoff and a retry budget, and use a circuit breaker.',
    },
    {
      id: 'outbox',
      ask: 'How do you save an order and publish its event without ever losing one of the two?',
      answer: 'Save both in one transaction, and publish from there',
      wrong: [
        'Publish the event first, then save the order',
        'Save the order first, then publish the event',
        'Do both at once, and undo the order if one fails',
      ],
      why: 'This is the outbox pattern. A crash between two separate steps loses one of them, whichever comes first. The event may be sent twice, so consumers must cope with repeats.',
    },
  ],
};
