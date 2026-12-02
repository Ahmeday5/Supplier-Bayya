import { BranchDto, toUpsertBranch } from './talabat.models';

describe('toUpsertBranch (PUT = full replace)', () => {
  const branch: BranchDto = {
    id: 7,
    storeId: 3,
    name: 'فرع المعادي',
    address: 'شارع 9',
    phoneNumber: '0100',
    latitude: 29.96,
    longitude: 31.25,
    deliveryRadiusKm: 10,
    baseDeliveryFee: 15,
    deliveryFeePerKm: 5,
    freeDeliveryThreshold: 1000,
    minimumOrderAmount: 150,
    estimatedDeliveryMinutes: 30,
    openingTime: '09:00:00',
    closingTime: '23:00:00',
    isOpen: true,
    isActive: false,
  };

  it('resends every field so nothing is reset, applying only the change', () => {
    const body = toUpsertBranch(branch, { isActive: true });
    expect(body).toEqual({
      name: 'فرع المعادي',
      address: 'شارع 9',
      phoneNumber: '0100',
      latitude: 29.96,
      longitude: 31.25,
      deliveryRadiusKm: 10,
      baseDeliveryFee: 15,
      deliveryFeePerKm: 5,
      freeDeliveryThreshold: 1000,
      minimumOrderAmount: 150,
      estimatedDeliveryMinutes: 30,
      openingTime: '09:00',
      closingTime: '23:00',
      isOpen: true,
      isActive: true,
    });
    expect('id' in body).toBeFalse();
  });

  it('keeps a 24h branch as null + null', () => {
    const body = toUpsertBranch({ ...branch, openingTime: null, closingTime: null });
    expect(body.openingTime).toBeNull();
    expect(body.closingTime).toBeNull();
  });
});
