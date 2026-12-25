import { EXPERIENCE_LEVELS } from '@backendmasters/shared';
import { getCategory } from '../catalog/categories';
import { CHALLENGES } from '../lab/challenges';
import { EXERCISES } from '../playground/content';
import { resourcesFor, type Published } from './resources';
import { getRoadmap, milestoneId, ROADMAPS, roadmapSteps } from './roadmaps';
import { doneKey, getStep, STEPS, type StepId } from './steps';

const ids = Object.keys(STEPS) as StepId[];

describe('steps', () => {
  it('only names topics that exist, because a topic’s tag comes from its name', () => {
    for (const id of ids) {
      for (const source of getStep(id).sources) {
        if (source.type === 'articles')
          expect(getCategory(source.track).topics, id).toContain(source.topic);
        if (source.type === 'lab')
          expect(CHALLENGES.map((challenge) => challenge.id)).toContain(source.challenge);
        if (source.type === 'exercise')
          expect(EXERCISES.map((exercise) => exercise.id)).toContain(source.id);
        if (source.type === 'questions' && source.level)
          expect(EXPERIENCE_LEVELS).toContain(source.level);
      }
    }
  });

  it('are all used, and each is kept under its own key', () => {
    const used = new Set(ROADMAPS.flatMap(roadmapSteps));
    expect(ids.filter((id) => !used.has(id))).toEqual([]);
    expect(new Set(ids.map(doneKey)).size).toBe(ids.length);
    expect(doneKey('lab-flash-sale')).toBe('lab:flash-sale');
    expect(doneKey('caching')).toBe('step:caching');
  });
});

describe('roadmaps', () => {
  it('have unique slugs, and prerequisites that lead somewhere else', () => {
    expect(new Set(ROADMAPS.map(({ slug }) => slug)).size).toBe(ROADMAPS.length);
    for (const { slug, prerequisites } of ROADMAPS) {
      for (const { roadmap } of prerequisites) {
        if (!roadmap) continue;
        expect(getRoadmap(roadmap)).toBeDefined();
        expect(roadmap).not.toBe(slug);
      }
    }
  });

  it.each(ROADMAPS)('$name never asks for the same step twice', (roadmap) => {
    const steps = roadmapSteps(roadmap);
    expect(new Set(steps).size).toBe(steps.length);
    expect(milestoneId(0)).toBe('milestone-1');
  });
});

describe('resourcesFor', () => {
  const published: Published = {
    articles: { caching: 1, 'sli-slo-sla': 2 },
    problems: { 'sliding-window': 3 },
    questions: { '/interview-questions?level=junior': 4 },
  };
  const links = (id: StepId) => resourcesFor(getStep(id).sources, published);

  it('links to what’s published', () => {
    expect(links('caching')).toEqual([
      { label: '1 article', href: '/articles?tag=caching' },
      { label: 'Exercise', href: '/playground#lru-cache' },
    ]);
    expect(links('slos')[0]?.label).toBe('2 articles');
    expect(links('sliding-window')).toEqual([
      { label: '3 problems', href: '/dsa?topic=sliding-window' },
    ]);
    expect(links('questions-junior')[0]?.href).toBe('/interview-questions?level=junior');
    expect(links('lab-flash-sale')[0]?.href).toBe('/lab#flash-sale');
  });

  it('leaves out what isn’t', () => {
    expect(links('kafka')).toEqual([{ label: 'Quiz', href: '/practice/kafka' }]);
    expect(links('microservices')).toEqual([]);
    expect(links('docker')).toEqual([]);
    expect(links('questions-senior')).toEqual([]);
  });
});
