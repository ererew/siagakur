import { Router } from 'express';
import { AppError } from '../lib/errorHandler.js';
import { approveKurProposal, runKurAudit } from '../agent/kurOrchestrator.js';
import { getProposalById, listProposals } from '../services/agentService.js';

const router = Router();

router.post('/audit', async (req, res, next) => {
  try {
    const umkmId = req.body?.umkm_id ? Number.parseInt(String(req.body.umkm_id), 10) : 1;
    const requestedPlafon = req.body?.requested_plafon
      ? Number(req.body.requested_plafon)
      : null;
    const requestedTenor = req.body?.requested_tenor
      ? Number.parseInt(String(req.body.requested_tenor), 10)
      : null;

    if (!Number.isInteger(umkmId) || umkmId <= 0) {
      throw new AppError('umkm_id tidak valid.', 400);
    }
    if (requestedPlafon !== null && (!Number.isFinite(requestedPlafon) || requestedPlafon <= 0)) {
      throw new AppError('requested_plafon harus angka positif.', 400);
    }
    if (
      requestedTenor !== null &&
      (!Number.isInteger(requestedTenor) || requestedTenor < 6 || requestedTenor > 60)
    ) {
      throw new AppError('requested_tenor harus antara 6 sampai 60 bulan.', 400);
    }

    const result = await runKurAudit({
      umkmId,
      requestedPlafon,
      requestedTenor,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/proposals', async (req, res, next) => {
  try {
    const umkmId = req.query.umkm_id ? Number.parseInt(String(req.query.umkm_id), 10) : 1;
    if (!Number.isInteger(umkmId) || umkmId <= 0) {
      throw new AppError('umkm_id tidak valid.', 400);
    }

    const proposals = await listProposals(umkmId);
    res.json({ proposals });
  } catch (err) {
    next(err);
  }
});

router.get('/proposals/:id', async (req, res, next) => {
  try {
    const proposalId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(proposalId) || proposalId <= 0) {
      throw new AppError('ID proposal tidak valid.', 400);
    }

    const detail = await getProposalById(proposalId);
    res.json(detail);
  } catch (err) {
    next(err);
  }
});

router.post('/approve/:id', async (req, res, next) => {
  try {
    const proposalId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(proposalId) || proposalId <= 0) {
      throw new AppError('ID proposal tidak valid.', 400);
    }

    const requestedPlafon = req.body?.requested_plafon
      ? Number(req.body.requested_plafon)
      : null;
    const requestedTenor = req.body?.requested_tenor
      ? Number.parseInt(String(req.body.requested_tenor), 10)
      : null;

    if (requestedPlafon !== null && (!Number.isFinite(requestedPlafon) || requestedPlafon <= 0)) {
      throw new AppError('requested_plafon harus angka positif.', 400);
    }
    if (
      requestedTenor !== null &&
      (!Number.isInteger(requestedTenor) || requestedTenor < 6 || requestedTenor > 60)
    ) {
      throw new AppError('requested_tenor harus antara 6 sampai 60 bulan.', 400);
    }

    const result = await approveKurProposal({
      proposalId,
      requestedPlafon,
      requestedTenor,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
