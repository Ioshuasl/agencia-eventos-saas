import { Router } from 'express';
import ExperienciaController from '../controller/Promotora/ExperienciaController';

const experienciaRoutes = Router();

// Rota para criar uma experiência
experienciaRoutes.post('/experiencias', async (req, res) => {
  const { descricao } = req.body;
  
  const resultado = await ExperienciaController.createExperiencia(descricao);

  // CORREÇÃO: Verificamos se a propriedade 'error' existe no objeto
  if (resultado && 'error' in resultado) {
    return res.status(400).json(resultado);
  }
  return res.status(201).json(resultado);
});

// Rota para listar todas as experiências
experienciaRoutes.get('/experiencias', async (req, res) => {
  const resultado = await ExperienciaController.findAllExperiencias();
  
  // CORREÇÃO: Verificamos se a propriedade 'error' existe no objeto
  if (resultado && 'error' in resultado) {
    return res.status(500).json(resultado);
  }
  return res.status(200).json(resultado);
});

// Rota para buscar uma experiência por ID
experienciaRoutes.get('/experiencias/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  
  const resultado = await ExperienciaController.findExperienciaById(id);

  // CORREÇÃO: Adicionamos as verificações na ordem correta
  if (resultado && 'error' in resultado) {
    return res.status(500).json(resultado);
  }
  // Primeiro checamos se o resultado é nulo (não encontrado)
  if (!resultado) {
    return res.status(404).json({ message: 'Experiência não encontrada' });
  }
  // Se não for nulo e não tiver a propriedade 'error', então é um sucesso.
  return res.status(200).json(resultado);
});

// Rota para atualizar uma experiência
experienciaRoutes.put('/experiencias/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { descricao } = req.body;

  const resultado = await ExperienciaController.updateExperiencia(id, descricao);

  // CORREÇÃO: Verificamos se a propriedade 'error' existe no objeto
  if (resultado && 'error' in resultado) {
    return res.status(404).json(resultado); // Pode ser 404 se não encontrou
  }
  return res.status(200).json(resultado);
});

// Rota para deletar uma experiência
experienciaRoutes.delete('/experiencias/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);

  const resultado = await ExperienciaController.deleteExperiencia(id);

  // CORREÇÃO: Verificamos se a propriedade 'error' existe no objeto
  if (resultado && 'error' in resultado) {
    return res.status(404).json(resultado);
  }
  return res.status(204).send(); // Sucesso, sem conteúdo para retornar
});

export default experienciaRoutes;