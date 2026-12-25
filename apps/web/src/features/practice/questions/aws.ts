import type { TopicQuestions } from '../question';

export const AWS: TopicQuestions = {
  junior: [
    {
      id: 'iam-role',
      ask: 'Why give an EC2 instance an IAM role rather than an access key?',
      answer: 'Its credentials are temporary and rotate themselves',
      wrong: [
        'It lets the instance do anything it needs to in the account',
        'It gives the instance a fixed address',
        'It works in every AWS account by default',
      ],
      why: 'There’s no long-lived secret to leak or to put in a file. The SDK finds the role’s credentials without any setup.',
    },
    {
      id: 's3-storage',
      ask: 'What kind of storage is S3?',
      answer: 'Object storage',
      wrong: ['Block storage', 'A shared file system', 'A key-value database'],
      why: 'You read and write whole objects over HTTP. For a disk use EBS, and for a file system several servers share use EFS.',
    },
    {
      id: 'region-zone',
      ask: 'How are Regions and Availability Zones related?',
      answer: 'A Region has several separate zones',
      wrong: [
        'A zone has several Regions',
        'They’re two names for one data centre',
        'Regions hold data, and zones hold servers',
      ],
      why: 'Zones have their own power and networking, but are close enough for fast connections. Running in two zones survives one of them failing.',
    },
    {
      id: 'lambda-timeout',
      ask: 'What’s the longest a single Lambda invocation can run?',
      answer: '15 minutes',
      wrong: ['30 seconds', '1 hour', 'As long as it needs'],
      why: 'Split longer work into steps with Step Functions, or run it as a container on ECS. Behind API Gateway, the caller stops waiting much sooner.',
    },
  ],
  mid: [
    {
      id: 'security-group-state',
      ask: 'What’s the key difference between a security group and a network ACL?',
      answer: 'Security groups remember connections',
      wrong: [
        'Only security groups can deny traffic',
        'Only network ACLs protect instances',
        'Security groups work on whole subnets',
      ],
      why: 'Allow a request in, and a security group lets the reply out by itself. An ACL needs a rule for each direction, applies to a subnet, and is the one that can deny.',
    },
    {
      id: 'visibility-timeout',
      ask: 'A worker receives an SQS message, then crashes. What happens to the message?',
      answer: 'It reappears after the visibility timeout',
      wrong: [
        'It’s gone, because it was delivered',
        'It goes straight to the dead-letter queue',
        'It goes back to whoever sent it',
      ],
      why: 'Receiving only hides a message, and the worker has to delete it. Set the timeout longer than the work takes, or a second worker will start on it.',
    },
    {
      id: 's3-endpoint',
      ask: 'How can a private subnet reach S3 without a NAT gateway?',
      answer: 'Through a gateway VPC endpoint',
      wrong: [
        'Through an internet gateway',
        'Through a security group rule',
        'Through a second private subnet',
      ],
      why: 'Traffic stays inside AWS, and the gateway endpoint has no hourly or data charge. NAT gateways charge for every gigabyte, which adds up with S3.',
    },
  ],
  senior: [
    {
      id: 'hot-partition',
      ask: 'Why can a DynamoDB table throttle requests when it has capacity to spare?',
      answer: 'One partition key gets most of the traffic',
      wrong: [
        'Its items have too many attributes',
        'It has no secondary index',
        'Its items are too small to be spread out evenly',
      ],
      why: 'Capacity is spread over partitions, and each one has its own limit. Choose a key with many values used evenly, or add a suffix to split a busy one.',
    },
    {
      id: 'explicit-deny',
      ask: 'One IAM policy allows a request, and another explicitly denies it. What happens?',
      answer: 'It’s denied',
      wrong: ['It’s allowed', 'The newer policy wins', 'The more specific policy wins'],
      why: 'An explicit deny always wins. With no matching statement at all, the request is denied too, but then an allow is enough to change that.',
    },
    {
      id: 'multi-az-vs-replica',
      ask: 'How does an RDS Multi-AZ standby instance differ from a read replica?',
      answer: 'The standby is for failover, and the replica for reads',
      wrong: [
        'The standby is for reads, and the replica for failover',
        'The standby lags behind, and the replica never does',
        'The standby is in another Region, the replica isn’t',
      ],
      why: 'The standby is copied to synchronously and takes no traffic until it’s needed. A read replica is copied to later, so it can be behind.',
    },
  ],
};
