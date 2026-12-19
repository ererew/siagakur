import { Router } from 'express';
import { requireRole } from '../lib/authMiddleware.js';
import { AppError } from '../lib/errorHandler.js';
import { approveKurProposal, runKurAudit } from '../agent/kurOrchestrator.js';
import { getProposalById, listProposals } from '../services/agentService.js';
import {
  askAssistant,
  clearAssistantMessages,
  listAssistantMessages,
} from '../services/assistantService.js';
import { logUserActivity } from '../services/telemetryService.js';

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
    logUserActivity({
      userId: req.user?.id || null,
      actorName: req.user?.organization_name || req.user?.full_name || `UMKM #${umkmId}`,
      actorRole: req.user?.role || 'UMKM_OWNER',
      actionType: 'RUN_AUDIT',
      actionDetail: `Menjalankan audit kesiapan KUR (proposal #${result.proposal.id}, PENDING_HUMAN)`,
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
    logUserActivity({
      userId: req.user?.id || null,
      actorName:
        req.user?.organization_name ||
        req.user?.full_name ||
        result.dossier?.business_name ||
        `Proposal #${proposalId}`,
      actorRole: req.user?.role || 'UMKM_OWNER',
      actionType: 'APPROVE_DOSSIER',
      actionDetail: `Menyetujui Dossier KUR #${proposalId} (APPROVED, skor ${result.proposal.readiness_score}/100)`,
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get(
  '/assistant/messages',
  requireRole('UMKM_OWNER', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const umkmId = req.query.umkm_id ? Number.parseInt(String(req.query.umkm_id), 10) : 1;
      if (!Number.isInteger(umkmId) || umkmId <= 0) {
        throw new AppError('umkm_id tidak valid.', 400);
      }

      const messages = await listAssistantMessages({ umkmId, actor: req.user });
      res.json({ messages });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/assistant/ask',
  requireRole('UMKM_OWNER', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const umkmId = req.body?.umkm_id ? Number.parseInt(String(req.body.umkm_id), 10) : 1;
      const question = String(req.body?.question || '').trim();
      const plafon = req.body?.plafon ? Number(req.body.plafon) : null;
      const tenor = req.body?.tenor ? Number.parseInt(String(req.body.tenor), 10) : null;

      if (!Number.isInteger(umkmId) || umkmId <= 0) {
        throw new AppError('umkm_id tidak valid.', 400);
      }
      if (!question) {
        throw new AppError('Pertanyaan tidak boleh kosong.', 400);
      }
      if (plafon !== null && (!Number.isFinite(plafon) || plafon <= 0)) {
        throw new AppError('plafon tidak valid.', 400);
      }
      if (tenor !== null && (!Number.isInteger(tenor) || tenor < 6 || tenor > 60)) {
        throw new AppError('tenor harus antara 6 sampai 60 bulan.', 400);
      }

      const result = await askAssistant({
        umkmId,
        question,
        plafon,
        tenor,
        actor: req.user,
      });
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/assistant/messages',
  requireRole('UMKM_OWNER', 'SUPER_ADMIN'),
  async (req, res, next) => {
    try {
      const umkmId = req.query.umkm_id ? Number.parseInt(String(req.query.umkm_id), 10) : 1;
      if (!Number.isInteger(umkmId) || umkmId <= 0) {
        throw new AppError('umkm_id tidak valid.', 400);
      }

      const result = await clearAssistantMessages({ umkmId, actor: req.user });
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
