import { parseSource } from '../../shared/import-parser.js';
self.onmessage = ({ data }) => {
  const models = [], errors = [];
  for (const file of data) {
    try { models.push(parseSource(file.name, file.text)); }
    catch (error) { errors.push(`${file.name}：${error.message}`); }
  }
  self.postMessage({ models, errors });
};
