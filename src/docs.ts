import swaggerJsdoc from 'swagger-jsdoc';

const errorSchema = {
  type: 'object',
  properties: {
    error: {
      type: 'object',
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
        details: { type: 'object', nullable: true },
      },
      required: ['code', 'message'],
    },
  },
};

const security = [{ ApiKeyAuth: [] }];

export const openapiSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Tiophill — API de Dados Sintéticos',
      version: '1.0.0',
      description:
        'Geração e validação de dados sintéticos brasileiros. Dados sintéticos gerados por algoritmos de check-digit; não correspondem a pessoas ou empresas reais.',
    },
    servers: [{ url: '/v1' }],
    components: {
      securitySchemes: {
        ApiKeyAuth: { type: 'apiKey', in: 'header', name: 'x-api-key' },
      },
      schemas: {
        Error: errorSchema,
        Cpf: {
          type: 'object',
          properties: {
            cpf: { type: 'string', example: '52998224725' },
            cpfFormatado: { type: 'string', example: '529.982.247-25' },
            estadoOrigem: { type: 'string', example: 'SP' },
            regiaoFiscal: { type: 'integer', example: 8 },
          },
        },
        Cnpj: {
          type: 'object',
          properties: {
            cnpj: { type: 'string', example: '12ABC34501DE35' },
            cnpjFormatado: { type: 'string', example: '12.ABC.345/01DE-35' },
            formato: { type: 'string', enum: ['alpha', 'legacy'] },
            tipo: { type: 'string', enum: ['matriz', 'filial'] },
            raiz: { type: 'string' },
            ordem: { type: 'string' },
            digitoVerificador: { type: 'string' },
          },
        },
        Pessoa: {
          type: 'object',
          properties: {
            nome: { type: 'string' },
            cpf: { type: 'string' },
            cpfFormatado: { type: 'string' },
            estadoOrigemCPF: { type: 'string' },
            rg: { type: 'string' },
            dataNascimento: { type: 'string', format: 'date' },
            endereco: {
              type: 'object',
              properties: {
                logradouro: { type: 'string' },
                numero: { type: 'string' },
                complemento: { type: 'string', nullable: true },
                bairro: { type: 'string' },
                cidade: { type: 'string' },
                uf: { type: 'string' },
                cep: { type: 'string' },
                cepFormatado: { type: 'string' },
              },
            },
            contatos: {
              type: 'object',
              properties: {
                email: { type: 'string', example: 'ana.silva@exemplo.test' },
                telefone: { type: 'string', example: '+5511987654321' },
              },
            },
          },
        },
        Cartao: {
          type: 'object',
          properties: {
            numero: { type: 'string' },
            numeroFormatado: { type: 'string' },
            bandeira: { type: 'string', enum: ['visa', 'mastercard', 'amex', 'elo', 'hipercard'] },
            cvv: { type: 'string' },
            validade: { type: 'string', example: '08/2029' },
            titular: { type: 'string' },
          },
        },
        CpfValidacao: {
          type: 'object',
          properties: {
            valid: { type: 'boolean' },
            cpf: { type: 'string' },
            cpfOriginal: { type: 'string' },
            reason: {
              type: 'string',
              nullable: true,
              enum: ['INVALID_LENGTH', 'ALL_SAME_DIGITS', 'INVALID_CHECK_DIGIT'],
            },
          },
        },
        CnpjValidacao: {
          type: 'object',
          properties: {
            valid: { type: 'boolean' },
            cnpj: { type: 'string' },
            cnpjOriginal: { type: 'string' },
            formato: { type: 'string', nullable: true, enum: ['alpha', 'legacy'] },
            reason: {
              type: 'string',
              nullable: true,
              enum: ['INVALID_LENGTH', 'INVALID_CHARACTERS', 'ALL_SAME_DIGITS', 'INVALID_CHECK_DIGIT'],
            },
          },
        },
      },
    },
    paths: {
      '/cpf': {
        get: {
          summary: 'Gera um CPF válido com estado de origem',
          security,
          responses: {
            200: { description: 'CPF gerado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Cpf' } } } },
            401: { description: 'Chave ausente ou inválida' },
            429: { description: 'Rate limit excedido' },
          },
        },
      },
      '/cnpj': {
        get: {
          summary: 'Gera um CNPJ válido (alfa por padrão)',
          security,
          parameters: [
            { name: 'format', in: 'query', schema: { type: 'string', enum: ['alpha', 'legacy'], default: 'alpha' } },
            { name: 'filial', in: 'query', schema: { type: 'boolean', default: false } },
          ],
          responses: {
            200: { description: 'CNPJ gerado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Cnpj' } } } },
            400: { description: 'Parâmetro inválido' },
            401: { description: 'Chave ausente ou inválida' },
            429: { description: 'Rate limit excedido' },
          },
        },
      },
      '/pessoas': {
        get: {
          summary: 'Gera uma pessoa sintética completa',
          security,
          responses: {
            200: { description: 'Pessoa gerada', content: { 'application/json': { schema: { $ref: '#/components/schemas/Pessoa' } } } },
            401: { description: 'Chave ausente ou inválida' },
            429: { description: 'Rate limit excedido' },
          },
        },
      },
      '/cartao-credito': {
        get: {
          summary: 'Gera um cartão de crédito sintético com BIN por bandeira',
          security,
          parameters: [
            { name: 'bandeira', in: 'query', schema: { type: 'string', enum: ['visa', 'mastercard', 'amex', 'elo', 'hipercard'] } },
          ],
          responses: {
            200: { description: 'Cartão gerado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Cartao' } } } },
            400: { description: 'Bandeira inválida' },
            401: { description: 'Chave ausente ou inválida' },
            429: { description: 'Rate limit excedido' },
          },
        },
      },
      '/cpf/validar': {
        post: {
          summary: 'Valida um CPF (formato + dígito verificador)',
          security,
          parameters: [
            { name: 'Idempotency-Key', in: 'header', required: false, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', properties: { cpf: { type: 'string', example: '529.982.247-25' } }, required: ['cpf'] },
              },
            },
          },
          responses: {
            200: { description: 'Resultado da validação', content: { 'application/json': { schema: { $ref: '#/components/schemas/CpfValidacao' } } } },
            400: { description: 'Corpo inválido' },
            401: { description: 'Chave ausente ou inválida' },
            429: { description: 'Rate limit excedido' },
          },
        },
      },
      '/cnpj/validar': {
        post: {
          summary: 'Valida um CNPJ (alfa ou legado)',
          security,
          parameters: [
            { name: 'Idempotency-Key', in: 'header', required: false, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { type: 'object', properties: { cnpj: { type: 'string', example: '12.ABC.345/01DE-35' } }, required: ['cnpj'] },
              },
            },
          },
          responses: {
            200: { description: 'Resultado da validação', content: { 'application/json': { schema: { $ref: '#/components/schemas/CnpjValidacao' } } } },
            400: { description: 'Corpo inválido' },
            401: { description: 'Chave ausente ou inválida' },
            429: { description: 'Rate limit excedido' },
          },
        },
      },
    },
  },
  apis: [],
});
