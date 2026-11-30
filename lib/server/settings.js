import PlatformSettings from '@/models/PlatformSettings';

export const DEFAULT_PLATFORM_SETTINGS = {
  platformName: 'Farm Fresh Market',
  platformCommissionRate: 10,
  minFarmerPayoutThreshold: 500,
  freeDeliveryThreshold: 199,
  defaultDeliveryFee: 30,
  autoApproveFarmers: false,
  autoApproveProducts: true,
  maintenanceMode: false,
  supportEmail: 'officialharsh2580@gmail.com',
  supportPhone: '+91 98765 43210',
};

export async function getPlatformSettings() {
  let doc = await PlatformSettings.findOne({ key: 'default' });
  if (!doc) {
    doc = await PlatformSettings.create({ key: 'default', ...DEFAULT_PLATFORM_SETTINGS });
  }
  return doc.toJSON();
}
