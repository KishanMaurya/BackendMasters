import type { TopicQuestions } from '../question';

export const DISTRIBUTED_SYSTEMS: TopicQuestions = {
  junior: [
    {
      id: 'cap',
      ask: 'In the CAP theorem, what do you choose between during a network partition?',
      answer: 'Consistency and availability',
      wrong: [
        'Speed and cost',
        'Consistency and durability',
        'Availability and partition tolerance',
      ],
      why: 'Partitions happen whether you like it or not, so tolerating them isn’t optional. While one lasts, a node either refuses to answer or risks an old answer.',
    },
    {
      id: 'eventual-consistency',
      ask: 'What does eventual consistency promise?',
      answer: 'Copies agree some time after writes stop',
      wrong: [
        'Every read sees the latest write',
        'A write succeeds only if every copy has it',
        'Copies are never more than a second behind',
      ],
      why: 'It says nothing about how long that takes. It suits like counts and feeds, but not checking a balance before a withdrawal.',
    },
    {
      id: 'idempotent',
      ask: 'What makes an operation idempotent?',
      answer: 'Doing it twice has the same effect as once',
      wrong: [
        'It can be undone',
        'It takes the same time whenever it runs',
        'It either fully succeeds or does nothing',
      ],
      why: '“Set the balance to 50” is idempotent, and “add 50” isn’t. It’s what makes a retry safe. An idempotency key lets the server recognise a repeat.',
    },
    {
      id: 'timeout-meaning',
      ask: 'A request to another service times out. What do you know about it?',
      answer: 'Not whether it was carried out',
      wrong: [
        'It was never carried out',
        'It was carried out, but slowly',
        'The other service has crashed',
      ],
      why: 'The request, the work or only the reply could have been lost. So you can retry safely only if the operation is idempotent.',
    },
  ],
  mid: [
    {
      id: 'quorum',
      ask: 'With five replicas, what does writing to three and reading from three give you?',
      answer: 'Every read meets at least one up-to-date copy',
      wrong: [
        'Every replica has every write',
        'Reads and writes never need to wait',
        'Two clients can’t write at the same time',
      ],
      why: 'Three and three is more than five, so the groups must overlap. It also survives two replicas failing. You still need versions to tell which copy is newest.',
    },
    {
      id: 'odd-cluster',
      ask: 'Why do consensus clusters usually have three or five nodes rather than four or six?',
      answer: 'The extra even node doesn’t survive more failures',
      wrong: [
        'An even number can’t form a majority',
        'Votes can only be split in an even cluster',
        'Each node needs exactly two neighbours',
      ],
      why: 'Four nodes need three for a majority, so they survive one failure, the same as three nodes. You pay for a node, and each write needs one more confirmation.',
    },
    {
      id: 'jitter',
      ask: 'Why add random jitter to exponential backoff?',
      answer: 'So clients don’t all retry at the same moment',
      wrong: [
        'So the total waiting time is shorter',
        'So the server can’t predict which client is calling',
        'So the first retry happens straight away',
      ],
      why: 'Clients that failed together would back off together, and hit the recovering service in waves. Randomness spreads them out.',
    },
  ],
  senior: [
    {
      id: 'fencing-token',
      ask: 'What does a fencing token protect against?',
      answer: 'A paused client writing after its lock has expired',
      wrong: [
        'Two clients asking for a lock at the same time',
        'A client that holds a lock for too long',
        'A lock server losing its data',
      ],
      why: 'The number goes up each time the lock is granted, and the storage refuses any write with an older one. The lock alone can’t help, because the client doesn’t know it was paused.',
    },
    {
      id: 'clock-ordering',
      ask: 'Why can’t you order events by comparing timestamps from two servers?',
      answer: 'Their clocks differ, so a later event can look earlier',
      wrong: [
        'Clocks only count in whole seconds',
        'Servers are set to different time zones',
        'Timestamps change when they’re sent over a network',
      ],
      why: 'Even synchronised clocks are milliseconds apart, and can jump backwards. Use a sequence from one place, or a logical clock such as a Lamport timestamp.',
    },
    {
      id: 'two-phase-commit',
      ask: 'What’s the main weakness of two-phase commit?',
      answer: 'If the coordinator dies, others can be stuck holding locks',
      wrong: [
        'Half of the participants can commit while the others roll back',
        'It can’t involve more than two databases',
        'It can’t roll back once voting has started',
      ],
      why: 'A participant that voted yes has to wait to hear the outcome. Many systems use a saga instead: separate local steps, each with a step that undoes it.',
    },
  ],
};
