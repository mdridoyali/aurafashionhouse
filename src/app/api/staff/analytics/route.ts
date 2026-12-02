import { connectDB } from "@/lib/db";
import { requireStaffForApi } from "@/lib/auth/session";
import { serializeDoc } from "@/lib/format";
import { Order } from "@/models/Order";
import { Product } from "@/models/Product";
import { User } from "@/models/User";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-response";

function toUtcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function toUtcMonthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

export async function GET() {
  try {
    const staff = await requireStaffForApi();
    if (!staff) return jsonError("Forbidden", 403);

    await connectDB();

    const now = new Date();
    const sevenDaysAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6));
    const thirtyDaysAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 29));
    const sixMonthsAgo = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    // Product/net revenue excluding delivery charge: max(0, subtotal - discount)
    const netRevenueExpr = {
      $max: [0, { $subtract: ["$subtotal", { $ifNull: ["$discount", 0] }] }],
    };

    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      pendingVerifications,
      revenueAgg,
      statusBreakdown,
      dailySales30Agg,
      monthlySales6mAgg,
      topProducts,
    ] = await Promise.all([
      Order.countDocuments(),
      User.countDocuments({ role: "user" }),
      Product.countDocuments({ isDeleted: false }),
      Order.countDocuments({ paymentStatus: "pending_verification" }),
      Order.aggregate<{
        totalRevenue: number;
        paidRevenue: number;
        totalDeliveryCharges: number;
      }>([
        { $match: { orderStatus: { $nin: ["cancelled", "returned"] } } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: netRevenueExpr },
            paidRevenue: {
              $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, netRevenueExpr, 0] },
            },
            totalDeliveryCharges: { $sum: { $ifNull: ["$deliveryCharge", 0] } },
          },
        },
      ]),
      Order.aggregate<{ _id: string; count: number }>([
        { $group: { _id: "$orderStatus", count: { $sum: 1 } } },
      ]),
      Order.aggregate<{ _id: string; revenue: number; orders: number }>([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
            orderStatus: { $nin: ["cancelled", "returned"] },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: netRevenueExpr },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate<{ _id: string; revenue: number; orders: number }>([
        {
          $match: {
            createdAt: { $gte: sixMonthsAgo },
            orderStatus: { $nin: ["cancelled", "returned"] },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            revenue: { $sum: netRevenueExpr },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Product.find({ isDeleted: false })
        .select("name slug soldCount basePrice totalStock")
        .sort({ soldCount: -1 })
        .limit(5)
        .lean(),
    ]);

    const dailyMap = new Map(dailySales30Agg.map((d) => [d._id, d]));
    const dailySales30d: Array<{ date: string; label: string; revenue: number; orders: number }> = [];
    for (let i = 0; i < 30; i++) {
      const d = new Date(thirtyDaysAgo.getTime());
      d.setUTCDate(thirtyDaysAgo.getUTCDate() + i);
      const key = toUtcDateKey(d);
      const row = dailyMap.get(key);
      dailySales30d.push({
        date: key,
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
        revenue: row?.revenue ?? 0,
        orders: row?.orders ?? 0,
      });
    }

    const sevenDayStartKey = toUtcDateKey(sevenDaysAgo);
    const dailySales7d = dailySales30d.filter((d) => d.date >= sevenDayStartKey);

    const monthMap = new Map(monthlySales6mAgg.map((m) => [m._id, m]));
    const monthlySales6m: Array<{ date: string; label: string; revenue: number; orders: number }> = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(Date.UTC(sixMonthsAgo.getUTCFullYear(), sixMonthsAgo.getUTCMonth() + i, 1));
      const key = toUtcMonthKey(d);
      const row = monthMap.get(key);
      monthlySales6m.push({
        date: key,
        label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit", timeZone: "UTC" }),
        revenue: row?.revenue ?? 0,
        orders: row?.orders ?? 0,
      });
    }

    const sevenDayRevenue = dailySales7d.reduce((acc, item) => acc + item.revenue, 0);
    const thirtyDayRevenue = dailySales30d.reduce((acc, item) => acc + item.revenue, 0);
    const sixMonthRevenue = monthlySales6m.reduce((acc, item) => acc + item.revenue, 0);

    return jsonOk({
      summary: {
        totalOrders,
        totalCustomers,
        totalProducts,
        pendingVerifications,
        totalRevenue: revenueAgg[0]?.totalRevenue ?? 0,
        paidRevenue: revenueAgg[0]?.paidRevenue ?? 0,
        totalDeliveryCharges: revenueAgg[0]?.totalDeliveryCharges ?? 0,
        sevenDayRevenue,
        thirtyDayRevenue,
        sixMonthRevenue,
      },
      statusBreakdown: statusBreakdown.map((s) => ({ status: s._id, count: s.count })),
      dailySales: dailySales30d,
      dailySales7d,
      dailySales30d,
      monthlySales6m,
      topProducts: serializeDoc(topProducts),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
