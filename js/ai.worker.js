import { Searcher, LEVELS } from './engine.js';

onmessage = ({ data: { id, fen, past, level } }) => {
  const r = new Searcher(fen, past).best(LEVELS[level]);
  postMessage({ id, move: r && r.uci });
};
