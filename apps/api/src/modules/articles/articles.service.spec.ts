import { NotFoundException } from '@nestjs/common';
import type { ArticleSummary } from '@backendmasters/shared';
import type { ArticlesRepository } from './articles.repository.js';
import { ArticlesService } from './articles.service.js';

const article = (slug: string) => ({ slug }) as ArticleSummary;

function setup(sameCategory: string[], newest: string[]) {
  const repository = {
    findBySlug: vi.fn().mockResolvedValue({ slug: 'self', categorySlug: 'hld' }),
    findPublished: vi.fn(({ category }: { category?: string }) =>
      Promise.resolve({
        items: (category ? sameCategory : newest).map(article),
        total: 0,
      }),
    ),
  };
  return {
    repository,
    service: new ArticlesService(repository as unknown as ArticlesRepository),
  };
}

const slugs = (items: ArticleSummary[]) => items.map((item) => item.slug);

describe('ArticlesService.getRelated', () => {
  it('prefers the same category and never includes the article itself', async () => {
    const { service, repository } = setup(['self', 'a', 'b', 'c'], ['x']);
    expect(slugs(await service.getRelated('self'))).toEqual(['a', 'b', 'c']);
    expect(repository.findPublished).toHaveBeenCalledTimes(1);
  });

  it('tops up from the newest articles without duplicates', async () => {
    const { service } = setup(['self', 'a'], ['self', 'a', 'x', 'y', 'z']);
    expect(slugs(await service.getRelated('self'))).toEqual(['a', 'x', 'y']);
  });

  it('returns what exists when there are too few articles', async () => {
    const { service } = setup(['self'], ['self']);
    expect(await service.getRelated('self')).toEqual([]);
  });

  it('throws 404 for an unknown article', async () => {
    const { service, repository } = setup([], []);
    repository.findBySlug.mockResolvedValue(null);
    await expect(service.getRelated('missing')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('ArticlesService.recordView', () => {
  const withRecordView = (recorded: boolean) =>
    new ArticlesService({
      recordView: vi.fn().mockResolvedValue(recorded),
    } as unknown as ArticlesRepository);

  it('resolves when the view was counted', async () => {
    await expect(withRecordView(true).recordView('a')).resolves.toBeUndefined();
  });

  it('answers 404 when no published article has the slug', async () => {
    await expect(withRecordView(false).recordView('a')).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('ArticlesService.recordFeedback', () => {
  function withFeedback(recorded: boolean) {
    const recordFeedback = vi.fn().mockResolvedValue(recorded);
    return {
      recordFeedback,
      service: new ArticlesService({ recordFeedback } as unknown as ArticlesRepository),
    };
  }

  it('keeps the reason for a no and drops one sent with a yes', async () => {
    const { service, recordFeedback } = withFeedback(true);
    await service.recordFeedback('a', { helpful: false, reason: 'unclear' });
    await service.recordFeedback('a', { helpful: false });
    await service.recordFeedback('a', { helpful: true, reason: 'unclear' });
    expect(recordFeedback.mock.calls).toEqual([
      ['a', false, 'unclear'],
      ['a', false, null],
      ['a', true, null],
    ]);
  });

  it('answers 404 when no published article has the slug', async () => {
    const { service } = withFeedback(false);
    await expect(service.recordFeedback('a', { helpful: true })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
