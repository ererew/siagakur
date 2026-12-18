import { Router } from 'express';
import { AppError } from '../lib/errorHandler.js';
import {
  createUmkmProfile,
  getUmkmSummary,
  listUmkmProfiles,
  updateUmkmSettings,
} from '../services/umkmService.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const scopeAll = req.query.all === 'true';
    const profiles = await listUmkmProfiles({
      user: scopeAll ? null : req.user || null,
    });
    res.json({ profiles });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const businessName = String(req.body?.business_name || '').trim();
    const ownerName = String(req.body?.owner_name || '').trim();
    const sector = String(req.body?.sector || '').trim();
    const district = String(req.body?.district || 'Coblong').trim();
    const targetPlafon = Number(req.body?.target_plafon);
    const targetTenor = Number.parseInt(String(req.body?.target_tenor ?? ''), 10);
    const annualInterestRate =
      req.body?.annual_interest_rate !== undefined && req.body?.annual_interest_rate !== ''
        ? Number(req.body.annual_interest_rate)
        : 6.0;

    if (!businessName || businessName.length > 150) {
      throw new AppError('Nama usaha wajib diisi (maksimal 150 karakter).', 400);
    }
    if (!ownerName || ownerName.length > 120) {
      throw new AppError('Nama pemilik usaha wajib diisi (maksimal 120 karakter).', 400);
    }
    if (!sector || sector.length > 100) {
      throw new AppError('Sektor usaha wajib diisi (maksimal 100 karakter).', 400);
    }
    if (!Number.isFinite(targetPlafon) || targetPlafon <= 0) {
      throw new AppError('Target plafon KUR harus berupa angka positif.', 400);
    }
    if (!Number.isInteger(targetTenor) || targetTenor < 6 || targetTenor > 60) {
      throw new AppError('Target tenor KUR harus antara 6 sampai 60 bulan.', 400);
    }
    if (!Number.isFinite(annualInterestRate) || annualInterestRate < 0 || annualInterestRate > 50) {
      throw new AppError('Suku bunga tahunan harus antara 0% sampai 50%.', 400);
    }

    const profile = await createUmkmProfile(
      {
        business_name: businessName,
        owner_name: ownerName,
        sector,
        district,
        target_plafon: targetPlafon,
        target_tenor: targetTenor,
        annual_interest_rate: annualInterestRate,
      },
      req.user || null
    );

    res.status(201).json({ profile });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/summary', async (req, res, next) => {
  try {
    const umkmId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(umkmId) || umkmId <= 0) {
      throw new AppError('ID UMKM tidak valid.', 400);
    }

    const plafon = req.query.plafon ? Number(req.query.plafon) : null;
    const tenor = req.query.tenor ? Number.parseInt(String(req.query.tenor), 10) : null;

    if (plafon !== null && (!Number.isFinite(plafon) || plafon <= 0)) {
      throw new AppError('Parameter plafon harus angka positif.', 400);
    }
    if (tenor !== null && (!Number.isInteger(tenor) || tenor < 6 || tenor > 60)) {
      throw new AppError('Parameter tenor harus antara 6 sampai 60 bulan.', 400);
    }

    const summary = await getUmkmSummary(umkmId, plafon, tenor);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/settings', async (req, res, next) => {
  try {
    const umkmId = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(umkmId) || umkmId <= 0) {
      throw new AppError('ID UMKM tidak valid.', 400);
    }
    const profile = await updateUmkmSettings(umkmId, req.body || {}, req.user || null);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

export default router;
