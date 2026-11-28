import { Router } from 'express';
import { gerarCpf } from '../generators/cpf';

export function cpfRouter(): Router {
  const router = Router();

  router.get('/cpf', (_req, res) => {
    res.json(gerarCpf());
  });

  return router;
}
