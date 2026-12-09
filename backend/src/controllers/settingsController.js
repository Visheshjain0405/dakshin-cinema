const Settings = require('../models/Settings');
const { sendSuccess } = require('../utils/apiResponse');

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne({ key: 'global' }).lean();
    if (!settings) {
      settings = await Settings.create({ key: 'global' });
    }
    return sendSuccess(res, settings, 'Settings fetched');
  } catch (err) {
    next(err);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const existing = await Settings.findOne({ key: 'global' });
    const payload = {
      key: 'global',
      ...(req.body.siteName !== undefined ? { siteName: req.body.siteName } : {}),
      ...(req.body.siteDescription !== undefined
        ? { siteDescription: req.body.siteDescription }
        : {}),
      ...(req.body.scraper
        ? {
            scraper: {
              ...(existing?.scraper?.toObject ? existing.scraper.toObject() : {}),
              ...req.body.scraper
            }
          }
        : {})
    };

    const updated = await Settings.findOneAndUpdate({ key: 'global' }, payload, {
      upsert: true,
      new: true,
      runValidators: true
    });

    return sendSuccess(res, updated, 'Settings updated');
  } catch (err) {
    next(err);
  }
};
