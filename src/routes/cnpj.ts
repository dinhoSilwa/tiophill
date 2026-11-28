import { Router } from 'express';
import type { CnpjFormat } from '../generators/cnpj';
import { gerarCnpj } from '../generators/cnpj';
import { AppError } from '../errors';

export function cnpjRouter(): Router {
  const router = Router();

  router.get('/cnpj', (req, res) => {
    const rawFormat = req.query.format;
    if (rawFormat !== undefined && rawFormat !== 'alpha' && rawFormat !== 'legacy') {
      throw new AppError(400, 'VALIDATION_ERROR', 'Parâmetro format inválido.', {
        valid: ['alpha', 'legacy'],
      });
    }

    let filial = false;
    const rawFilial = req.query.filial;
    if (rawFilial !== undefined) {
      if (rawFilial === 'true' || rawFilial === '1') filial = true;
      else if (rawFilial === 'false' || rawFilial === '0') filial = false;
      else {
        throw new AppError(400, 'VALIDATION_ERROR', 'Parâmetro filial inválido.', {
          valid: ['true', 'false'],
        });
      }
    }

    res.json(gerarCnpj({ format: rawFormat as CnpjFormat | undefined, filial }));
  });

  return router;
}
