import type { TopicQuestions } from '../question';

export const GO: TopicQuestions = {
  junior: [
    {
      id: 'goroutine',
      ask: 'How do you run a function in a goroutine?',
      answer: 'Write `go` before the call',
      wrong: [
        'Declare the function with `async`',
        'Pass it to `runtime.Start`',
        'Send it to a channel',
      ],
      why: 'It starts with a few kilobytes of stack, so having thousands is normal. The program doesn’t wait for them when `main` returns, so use a `sync.WaitGroup`.',
    },
    {
      id: 'errors',
      ask: 'How does a Go function usually report that it failed?',
      answer: 'It returns an `error` as its last value',
      wrong: [
        'It throws an exception',
        'It sets an error code that the caller can look up',
        'It calls `panic`',
      ],
      why: 'The caller checks `if err != nil`. `panic` is for bugs and impossible states, not for a missing file.',
    },
    {
      id: 'defer',
      ask: 'When does `defer file.Close()` close the file?',
      answer: 'When the surrounding function returns',
      wrong: [
        'When the current block ends',
        'When the garbage collector finds it unused',
        'As soon as the last read finishes',
      ],
      why: 'It’s the function, not the block. In a loop that opens many files, they all stay open until the function ends, so move the body into its own function.',
    },
    {
      id: 'nil-slice',
      ask: 'What is the zero value of a slice, and can you append to it?',
      answer: '`nil`, and you can',
      wrong: [
        '`nil`, and appending panics',
        'An empty slice with room for eight',
        'There isn’t one until you call `make`',
      ],
      why: '`append` allocates when it needs to, and `len` of a nil slice is 0. Maps are different: writing to a nil map panics.',
    },
  ],
  mid: [
    {
      id: 'unbuffered-send',
      ask: 'What happens when you send on an unbuffered channel and nobody is receiving?',
      answer: 'The sender waits until somebody is',
      wrong: ['The value is dropped', 'The program panics', 'The channel grows to hold the value'],
      why: 'Sending and receiving meet at the same moment, so it also synchronises the two. If every goroutine ends up waiting, the runtime reports a deadlock.',
    },
    {
      id: 'concurrent-map',
      ask: 'Two goroutines write to the same map without a lock. What can happen?',
      answer: 'The program can crash',
      wrong: ['The last write wins, safely', 'The map locks itself', 'The compiler rejects it'],
      why: 'Maps aren’t safe for concurrent writes, and the runtime stops the program when it notices. Use a `sync.Mutex`, and run your tests with `-race`.',
    },
    {
      id: 'context',
      ask: 'What is `context.Context` mainly for?',
      answer: 'Passing cancellation and deadlines down the calls',
      wrong: [
        'Holding the service’s configuration',
        'Sharing memory between goroutines safely',
        'Naming goroutines so they can be debugged',
      ],
      why: 'When a client disconnects or time runs out, everything given the context can stop. It only works if you pass it on, and check `ctx.Done()` in long work.',
    },
  ],
  senior: [
    {
      id: 'goroutine-leak',
      ask: 'A goroutine sends its result on an unbuffered channel, but the caller has timed out and left. What happens to it?',
      answer: 'It waits for ever, and leaks',
      wrong: [
        'It’s collected once the channel is unreachable',
        'The send fails and returns an error',
        'It’s stopped when the caller returns',
      ],
      why: 'Nothing will ever receive. Give the channel a buffer of one, or use `select` to wait for `ctx.Done()` as well.',
    },
    {
      id: 'slice-aliasing',
      ask: 'What does this print, after appending to part of `a`?',
      code: 'a := []int{1, 2, 3}\nb := append(a[:2], 9)\n_ = b\nfmt.Println(a)',
      answer: '`[1 2 9]`',
      wrong: ['`[1 2 3]`', '`[1 2 3 9]`', '`[1 2]`'],
      why: '`a[:2]` shares its array with `a` and has room for one more, so `append` writes over the 3. Use `a[:2:2]` to limit the capacity, or `slices.Clone`.',
    },
    {
      id: 'typed-nil',
      ask: 'A function returns a nil `*MyError` as an `error`. Why is `err != nil` true?',
      answer: 'The interface still holds a type',
      wrong: [
        'Pointers are never equal to `nil`',
        '`*MyError` has no `Error` method',
        'The compiler swaps in an empty error',
      ],
      why: 'An interface is nil only when both its type and its value are. Return a plain `nil`, and declare the variable as `error` rather than `*MyError`.',
    },
  ],
};
