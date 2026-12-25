import { CHALLENGES } from '../challenges';
import { sameDesign } from '../design';
import { simulate } from '../simulate';
import { decorateEdges, toDesign, toFlowEdges, toFlowNode } from './flow-model';

describe('flow model', () => {
  it.each(CHALLENGES)('draws $name and reads it back unchanged', ({ start, solution }) => {
    for (const design of solution ? [start, solution] : [start]) {
      const drawn = toDesign(design.nodes.map(toFlowNode), toFlowEdges(design));
      expect(sameDesign(drawn, design)).toBe(true);
    }
  });

  it('labels connections with their traffic, and animates only queued work', () => {
    const { solution, traffic } = CHALLENGES.find(({ id }) => id === 'flash-sale') ?? {};
    if (!solution || !traffic) throw new Error('The flash sale has a solution');
    const edges = decorateEdges(toFlowEdges(solution), solution, simulate(solution, traffic));
    const find = (id: string) => edges.find((edge) => edge.id === id);
    expect(find('client-1->load-balancer-1')).toMatchObject({ label: '4k/s', animated: false });
    expect(find('service-1->rabbitmq-1')).toMatchObject({ label: '3.2k/s', animated: true });
  });
});
