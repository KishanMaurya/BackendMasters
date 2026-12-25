import type { TopicQuestions } from '../question';

export const JAVA: TopicQuestions = {
  junior: [
    {
      id: 'string-equality',
      ask: 'What does `==` compare when both sides are `String` objects?',
      answer: 'Whether they’re the same object',
      wrong: [
        'Whether their text matches',
        'Their lengths first, and then their text',
        'Their hash codes',
      ],
      why: 'Use `equals` for the text. `==` sometimes seems to work because identical literals share one object, which hides the bug until a string comes from input.',
    },
    {
      id: 'arraylist',
      ask: 'How does an `ArrayList` differ from an array?',
      answer: 'It grows as you add to it',
      wrong: [
        'It can hold an `int` without boxing it',
        'It keeps its items sorted',
        'It drops duplicates',
      ],
      why: 'It’s backed by an array that’s replaced with a larger one when it fills up. It holds objects only, so an `int` is boxed as an `Integer`.',
    },
    {
      id: 'finally',
      ask: 'When does a `finally` block run?',
      answer: 'Whether or not something was thrown',
      wrong: [
        'Only when something was thrown',
        'Only when nothing was thrown',
        'Only when the exception wasn’t caught',
      ],
      why: 'That makes it the place to release things. For anything closeable, try-with-resources is shorter and harder to get wrong.',
    },
    {
      id: 'final-variable',
      ask: 'What does `final` mean on a local variable?',
      answer: 'It can’t be assigned again',
      wrong: [
        'The object it holds can’t change',
        'It’s shared by every instance',
        'It must be set when it’s declared',
      ],
      why: 'You can still add to a `final` list. For a list that can’t change, use `List.of` or `List.copyOf`.',
    },
  ],
  mid: [
    {
      id: 'equals-hashcode',
      ask: 'Why must a class that overrides `equals` override `hashCode` too?',
      answer: 'Equal objects must have the same hash',
      wrong: [
        '`equals` calls `hashCode` before it compares',
        'The class won’t compile without it',
        'Its objects couldn’t be sorted',
      ],
      why: 'A `HashMap` uses the hash to choose where to look. If two equal keys have different hashes, you put a value in with one and can’t find it with the other.',
    },
    {
      id: 'volatile',
      ask: 'What does `volatile` guarantee about a field?',
      answer: 'Other threads see the latest value written',
      wrong: [
        '`count++` on it becomes atomic',
        'Only one thread at a time can read or write it',
        'Its value is never garbage collected',
      ],
      why: 'It’s about visibility, not atomicity. `count++` is still a read, an add and a write, so use `AtomicInteger` for counters.',
    },
    {
      id: 'optional',
      ask: 'What’s the point of returning `Optional<User>` instead of `null`?',
      answer: 'The signature says there may be no user',
      wrong: [
        'It takes less memory than `null`',
        'It stops the method throwing',
        'It delays the lookup until somebody needs it',
      ],
      why: 'Callers have to decide what to do when it’s empty, instead of finding out from a `NullPointerException`. It’s meant for return values, not fields.',
    },
  ],
  senior: [
    {
      id: 'virtual-threads',
      ask: 'What do virtual threads make cheap?',
      answer: 'Blocking on I/O, with a thread for each task',
      wrong: [
        'CPU-heavy work, such as encoding video',
        'Sharing data between threads without locks',
        'Starting the JVM',
      ],
      why: 'A blocked virtual thread frees the platform thread under it, so you can have a million of them waiting. They don’t add CPU, and shared data still needs protecting.',
    },
    {
      id: 'gc-pause-target',
      ask: 'With the G1 collector, what is `-XX:MaxGCPauseMillis=100`?',
      answer: 'A target it tries to meet',
      wrong: [
        'A limit that no pause can exceed',
        'How often a collection starts',
        'The total pause time allowed each second',
      ],
      why: 'G1 chooses how much to collect at a time to aim for it. Set it too low and collection falls behind. For very short pauses on a large heap, look at ZGC.',
    },
    {
      id: 'deadlock-order',
      ask: 'Two threads each hold a lock the other one needs. What would have prevented it?',
      answer: 'Always taking the locks in the same order',
      wrong: [
        'Declaring both locks `volatile`',
        'Giving one of the threads a higher priority',
        'Making each lock a `static` field',
      ],
      why: 'With one agreed order, nobody can hold the second lock while waiting for the first. When you can’t agree an order, use `tryLock` with a timeout.',
    },
  ],
};
