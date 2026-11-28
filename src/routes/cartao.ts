import { Router } from 'express';
import { BANDEIRAS, gerarCartao, type Bandeira } from '../generators/cartao';
import { AppError } from '../errors';

export function cartaoRouter(): Router {
  const router = Router();

  router.get('/cartao-credito', (req, res) => {
    const raw = req.query.bandeira;
    if (raw !== undefined && (typeof raw !== 'string' || !BANDEIRAS.includes(raw as Bandeira))) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Parâmetro bandeira inválido.', {
        valid: BANDEIRAS,
      });
    }

    res.json(gerarCartao(raw as Bandeira | undefined));
  });

  return router;
}
