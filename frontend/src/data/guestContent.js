
export const SAMPLE_LESSON = {
  subject: 'Python',
  topic: 'Lists',
  title: 'Understanding Python Lists',
  skillLevel: 'Beginner',
  duration: '5 min read',

  introduction:
    'A Python list is an ordered, mutable collection of items. Lists allow you to store and manage multiple values using a single variable.',

  objectives: [
    'Create a Python list.',
    'Access elements using indexing.',
    'Add and remove list elements.',
    'Understand why lists are mutable.',
  ],

  sections: [
    {
      title: '1. Creating a list',
      description:
        'Lists are created using square brackets. They can contain values of different data types and allow duplicate values.',

      code: `fruits = ["apple", "banana", "mango"]

print(fruits)`,

      output: "['apple', 'banana', 'mango']",

      explanation:
        'The variable fruits stores three strings in their original insertion order.',
    },
    {
      title: '2. Accessing list elements',
      description:
        'Python uses zero-based indexing. The first element has index 0, and negative indexing allows access from the end of a list.',

      code: `fruits = ["apple", "banana", "mango"]

print(fruits[0])
print(fruits[-1])`,

      output: `apple
mango`,

      explanation:
        'Index 0 accesses the first element. Index -1 accesses the last element.',
    },
    {
      title: '3. Modifying a list',
      description:
        'Lists are mutable, meaning their contents can be changed after creation. The append() method adds an item, while remove() removes the first matching item.',

      code: `fruits = ["apple", "banana", "mango"]

fruits.append("orange")
fruits.remove("banana")

print(fruits)`,

      output: "['apple', 'mango', 'orange']",

      explanation:
        'Orange is added to the end of the list, and banana is removed.',
    },
  ],

  commonMistakes: [
    'Remember that indexing starts at 0, not 1.',
    'Accessing an index outside the list raises IndexError.',
    'Removing a value that does not exist raises ValueError.',
  ],

  takeaways: [
    'Lists are ordered and mutable.',
    'Lists support positive and negative indexing.',
    'append() adds an item to the end of a list.',
    'remove() removes the first matching value.',
  ],
};


export const SAMPLE_QUIZ = [
  {
    id: 1,
    question: 'Which syntax creates a Python list?',
    options: [
      '(1, 2, 3)',
      '[1, 2, 3]',
      '{1, 2, 3}',
      '"1, 2, 3"',
    ],
    correctIndex: 1,
    explanation:
      'Square brackets are used to create Python lists.',
  },
  {
    id: 2,
    question: 'What is the index of the first element in a Python list?',
    options: [
      '1',
      '-1',
      '0',
      '2',
    ],
    correctIndex: 2,
    explanation:
      'Python uses zero-based indexing, so the first element has index 0.',
  },
  {
    id: 3,
    question: 'Which method adds an item to the end of a list?',
    options: [
      'append()',
      'remove()',
      'clear()',
      'pop()',
    ],
    correctIndex: 0,
    explanation:
      'The append() method adds a single item to the end of an existing list.',
  },
  {
    id: 4,
    question: 'What does it mean when we say a list is mutable?',
    options: [
      'It cannot contain strings.',
      'It cannot contain duplicates.',
      'It cannot be modified.',
      'Its contents can be changed.',
    ],
    correctIndex: 3,
    explanation:
      'Mutable objects can be modified after creation.',
  },
  {
    id: 5,
    question: 'What does fruits[-1] return?',
    options: [
      'The first element',
      'The last element',
      'The length of the list',
      'An empty list',
    ],
    correctIndex: 1,
    explanation:
      'Negative index -1 accesses the last element of a non-empty list.',
  },
];
