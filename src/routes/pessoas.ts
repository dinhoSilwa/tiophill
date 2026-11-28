import { Router } from 'express';
import { gerarPessoa } from '../generators/pessoa';

export function pessoasRouter(): Router {
  const router = Router();

  router.get('/pessoas', (_req, res) => {
    res.json(gerarPessoa());
  });

  return router;
}
