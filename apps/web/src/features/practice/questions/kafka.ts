import type { TopicQuestions } from '../question';

export const KAFKA: TopicQuestions = {
  junior: [
    {
      id: 'partitions',
      ask: 'What is a Kafka topic divided into?',
      answer: 'Partitions',
      wrong: ['Consumer groups', 'Offsets', 'Brokers'],
      why: 'Each one is a log that’s only added to, and lives on several brokers for safety. Partitions are what let many consumers share a topic.',
    },
    {
      id: 'ordering',
      ask: 'Where does Kafka guarantee the order of records?',
      answer: 'Within one partition',
      wrong: [
        'Across the whole topic',
        'Across a consumer group',
        'Across records with the same timestamp',
      ],
      why: 'Two partitions are read at their own pace. If you need order across the whole topic, you need one partition, which limits you to one consumer.',
    },
    {
      id: 'offset',
      ask: 'What is an offset?',
      answer: 'A record’s position in its partition',
      wrong: [
        'The delay between sending and storing a record',
        'The time a record was written',
        'How many copies of a record exist',
      ],
      why: 'A consumer group commits the offset it has reached, so it can carry on from there. Going back to an earlier offset replays the records.',
    },
    {
      id: 'retention',
      ask: 'What happens to a record after a consumer has read it?',
      answer: 'It stays until the retention limit',
      wrong: [
        'It’s deleted straight away',
        'It moves on to the next consumer',
        'It’s deleted once every group has read it',
      ],
      why: 'Reading doesn’t remove anything, so many groups can read the same topic. A group that falls behind for longer than the retention period loses records.',
    },
  ],
  mid: [
    {
      id: 'idle-consumers',
      ask: 'A topic has 6 partitions, and a group has 8 consumers. What do the extra two do?',
      answer: 'Nothing, until another one leaves',
      wrong: [
        'Share partitions with the other consumers',
        'Read from the replicas',
        'Make Kafka add two partitions',
      ],
      why: 'Within a group, each partition goes to one consumer. So the number of partitions is the most consumers that can be useful.',
    },
    {
      id: 'record-key',
      ask: 'How do you keep all the events of one order in sequence?',
      answer: 'Use the order’s id as the record key',
      wrong: [
        'Give them all the same timestamp',
        'Create a consumer group for each order',
        'Set `acks=all` on the producer',
      ],
      why: 'Records with the same key go to the same partition, and a partition is in order. Without a key, they’re spread across all of them.',
    },
    {
      id: 'at-least-once',
      ask: 'A consumer processes a record, then crashes before committing its offset. What happens next?',
      answer: 'The record is processed again',
      wrong: [
        'The record is lost',
        'The partition waits for that consumer to return',
        'The producer sends the record again',
      ],
      why: 'This is at-least-once delivery, so make the processing safe to repeat. Committing before processing would lose the record instead.',
    },
  ],
  senior: [
    {
      id: 'min-insync',
      ask: 'With three replicas, what does `acks=all` need so that losing one broker can’t lose confirmed data?',
      answer: '`min.insync.replicas=2`',
      wrong: ['`retries=0`', '`auto.offset.reset=earliest`', '`replica.fetch.max.bytes=2`'],
      why: '`acks=all` waits for the replicas that are in sync, and that can be just the leader. With a minimum of 2, the write fails rather than existing in one place only.',
    },
    {
      id: 'exactly-once-limits',
      ask: 'What does Kafka’s exactly-once processing not cover?',
      answer: 'Effects outside Kafka, such as sending an email',
      wrong: [
        'Reading one topic and writing to another',
        'A producer sending the same record twice',
        'Committing offsets together with the output',
      ],
      why: 'Transactions cover records and offsets in Kafka. A payment or an email needs its own protection, such as an idempotency key.',
    },
    {
      id: 'adding-partitions',
      ask: 'What can break when you add partitions to a busy topic that uses keys?',
      answer: 'The order of events for a key',
      wrong: [
        'The offsets already committed',
        'The records already written',
        'The replication factor',
      ],
      why: 'The key is hashed over the number of partitions, so new events may go to a different one while the old partition still has some waiting. Start with more partitions than you need.',
    },
  ],
};
