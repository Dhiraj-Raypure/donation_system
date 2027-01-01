import { mastersByKind } from "./masters";
export async function donationMasters(alsoIds = []) {
    const m = await mastersByKind(alsoIds);
    return {
        branch: m.BRANCH, donationType: m.DONATION_TYPE, utilisation: m.DONATION_UTILISATION, reason: m.DONATION_REASON,
        donationForm: m.DONATION_FORM, sweetItem: m.SWEET_ITEM, foodGoodsItem: m.FOOD_GOODS_ITEM,
    };
}
