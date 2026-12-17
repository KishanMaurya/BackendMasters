import { move } from './reorder';
import { curriculumModuleSchema } from './schemas';

const ID_A = '00000000-0000-4000-8000-00000000000a';
const ID_B = '00000000-0000-4000-8000-00000000000b';

describe('move', () => {
  it('moves an item without changing the original', () => {
    const items = ['a', 'b', 'c'];
    expect(move(items, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(move(items, 0, 1)).toEqual(['b', 'a', 'c']);
    expect(items).toEqual(['a', 'b', 'c']);
  });

  it('ignores a move past either end', () => {
    expect(move(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
    expect(move(['a', 'b'], 1, 2)).toEqual(['a', 'b']);
  });
});

describe('curriculumModuleSchema', () => {
  const valid = {
    number: 3,
    slug: 'queues',
    title: 'Queues',
    description: '',
    categorySlug: 'aws',
    articleIds: [ID_A, ID_B],
  };

  it('accepts a module', () => {
    expect(curriculumModuleSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    [{ number: 0 }, 'number'],
    [{ number: Number.NaN }, 'number'],
    [{ slug: 'Not A Slug' }, 'slug'],
    [{ title: '  ' }, 'title'],
    [{ categorySlug: 'nope' }, 'categorySlug'],
    [{ articleIds: [ID_A, ID_A] }, 'articleIds'],
  ])('refuses %j', (change, field) => {
    const result = curriculumModuleSchema.safeParse({ ...valid, ...change });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path[0]).toBe(field);
  });
});
