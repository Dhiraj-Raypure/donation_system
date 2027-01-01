/**
 * FAKE DEVELOPMENT DATA ONLY.
 * - Refuses to run unless DATABASE_URL is a local database whose name ends in "_dev".
 * - Every fake master label starts with "[FAKE]"; donor names are obviously fake;
 *   remarks say FAKE-DEV-DATA. Real databases keep master tables EMPTY until verified
 *   legacy values are loaded.
 * - Dev-user passwords are random and printed ONCE.
 */
import { PrismaClient } from "@prisma/client";
import { hashSync } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { buildDonorSearchText } from "../src/lib/text.js";
import { encryptText } from "../src/lib/crypto.js";
function assertDevDatabase() {
    const raw = process.env.DATABASE_URL;
    if (!raw)
        throw new Error("DATABASE_URL is not set.");
    const url = new URL(raw);
    const db = url.pathname.replace(/^\//, "");
    const localHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
    if (!localHost || !/_dev$/.test(db) || process.env.NODE_ENV === "production") {
        throw new Error(`Refusing to seed: host="${url.hostname}" db="${db}". Allowed only on a local database named *_dev.`);
    }
}
const FAKE = "FAKE-DEV-DATA";
const prisma = new PrismaClient();
async function main() {
    assertDevDatabase();
    // ---- users ----
    const users = [
        { username: "dev-admin", displayName: "Dev Admin", role: "ADMIN" },
        { username: "dev-staff", displayName: "Dev Staff", role: "STAFF" },
        { username: "dev-viewer", displayName: "Dev Viewer", role: "VIEWER" },
    ];
    console.log("\nDev users (passwords shown once):");
    for (const u of users) {
        const password = randomBytes(9).toString("base64url");
        await prisma.appUser.upsert({
            where: { username: u.username },
            update: { passwordHash: hashSync(password, 12) },
            create: { ...u, passwordHash: hashSync(password, 12), mustChangePassword: false },
        });
        console.log(`  ${u.username} (${u.role})  ${password}`);
    }
    await prisma.appSetting.upsert({
        where: { key: "currency_code" },
        update: {},
        create: { key: "currency_code", value: "INR" }, // ASSUMPTION, unconfirmed
    });
    // ---- fake masters ----
    const fakeMasters = {
        BRANCH: ["[FAKE] शाखा अ", "[FAKE] Branch B"],
        CITY: ["[FAKE] पुणे", "[FAKE] Testpur"],
        STATE: ["[FAKE] महाराष्ट्र"],
        DONATION_TYPE: ["[FAKE] प्रकार १", "[FAKE] Type 2"],
        DONATION_UTILISATION: ["[FAKE] विनियोग १"],
        DONATION_REASON: ["[FAKE] कारण १", "[FAKE] Reason 2"],
        DONATION_FORM: ["[FAKE] स्वरूप १"],
        SWEET_ITEM: ["[FAKE] मिठाई १"],
        FOOD_GOODS_ITEM: ["[FAKE] वस्तू १"],
    };
    for (const [kind, labels] of Object.entries(fakeMasters)) {
        await prisma.masterValue.createMany({
            data: labels.map((label, i) => ({ kind, label, sortOrder: i, isDefault: i === 0 && ["CITY", "STATE", "BRANCH"].includes(kind) })),
            skipDuplicates: true,
        });
    }
    const m = async (kind, label) => (await prisma.masterValue.findUniqueOrThrow({ where: { kind_label: { kind, label } } })).id;
    if ((await prisma.donor.count()) > 0) {
        console.log("\nDonors already exist; skipping fake donors/receipts.");
        return;
    }
    // ---- fake donors (+ separate private details with invalid phone/PAN patterns) ----
    const donorInputs = [
        { firstName: "Test", middleName: null, lastName: "Donor One", phone: "0000000001", pan: "FAKE00001X" },
        { firstName: "चाचणी", middleName: "नमुना", lastName: "दाता दोन", phone: "0000000002", pan: null },
        { firstName: "Sample Trust", middleName: null, lastName: null, phone: null, pan: null },
    ];
    const donorIds = [];
    for (const d of donorInputs) {
        const donor = await prisma.donor.create({
            data: {
                firstName: d.firstName,
                middleName: d.middleName,
                lastName: d.lastName,
                address: "FAKE ADDRESS, NOT REAL",
                cityId: await m("CITY", "[FAKE] पुणे"),
                stateId: await m("STATE", "[FAKE] महाराष्ट्र"),
                pincode: "000001",
                nimitta: FAKE,
                searchText: buildDonorSearchText(d),
                private: {
                    create: { phone: d.phone, panEncrypted: d.pan && process.env.PAN_ENCRYPTION_KEY ? encryptText(d.pan) : null, panLast4: d.pan && process.env.PAN_ENCRYPTION_KEY ? d.pan.slice(-4) : null },
                },
            },
        });
        donorIds.push(donor.id);
    }
    // ---- fake receipts (duplicate receipt number on purpose, like the legacy data) ----
    const branch = await m("BRANCH", "[FAKE] शाखा अ");
    const common = {
        branchId: branch,
        donationTypeId: await m("DONATION_TYPE", "[FAKE] प्रकार १"),
        utilisationId: await m("DONATION_UTILISATION", "[FAKE] विनियोग १"),
        reasonId: await m("DONATION_REASON", "[FAKE] कारण १"),
        donationFormId: await m("DONATION_FORM", "[FAKE] स्वरूप १"),
        sweetItemId: await m("SWEET_ITEM", "[FAKE] मिठाई १"),
        foodGoodsItemId: await m("FOOD_GOODS_ITEM", "[FAKE] वस्तू १"),
        remarks: FAKE,
    };
    await prisma.donation.createMany({
        data: [
            { receiptNumber: "T-0001", receiptDate: new Date("2026-01-15"), accountingDate: new Date("2026-01-16"), donorId: donorIds[0], amount: "1100.00", paymentMethod: "CASH", ...common, utilisationDate: new Date("2026-01-20"), tithiText: "चैत्र शुद्ध (FAKE)", tithiParts: ["चैत्र", "शुद्ध", "", ""] },
            { receiptNumber: "T-0001", receiptDate: new Date("2026-02-01"), donorId: donorIds[1], amount: "5000.00", paymentMethod: "CHEQUE", paymentReference: "FAKE-CHQ-123", ...common },
            { receiptNumber: "T-0002", receiptDate: new Date("2026-03-10"), donorId: donorIds[1], amount: "251.00", paymentMethod: "UNKNOWN", ...common },
            { receiptNumber: "T-0003", receiptDate: new Date("2026-03-11"), donorId: donorIds[2], amount: "21000.00", paymentMethod: "CASH", branchId: branch, remarks: FAKE },
        ],
    });
    // ---- fake material donation ----
    await prisma.materialDonation.create({
        data: {
            receiptNumber: "V-0001",
            receiptDate: new Date("2026-02-05"),
            donorId: donorIds[0],
            amount: "1500.50",
            note: FAKE,
            items: { create: [{ category: "book", description: "FAKE books", sortOrder: 0 }, { category: "furniture", description: "FAKE chair", sortOrder: 1 }] },
        },
    });
    // ---- fake photo catalogue entry (UI deferred) ----
    await prisma.photoCatalogEntry.create({ data: { photoNo: "FAKE-P1", photoType: "FAKE", name: "FAKE photo", remarks: FAKE } });
    console.log("\nFake seed complete (dev DB only).");
}
main()
    .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); })
    .finally(() => prisma.$disconnect());
