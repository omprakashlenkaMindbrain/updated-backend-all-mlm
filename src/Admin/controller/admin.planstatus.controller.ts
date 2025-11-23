//admin > admin.paymentstatus.ts

import config from "config";
import { Request, Response } from "express";
import mongoose from "mongoose";
import { planmodel } from "../../plan/model/plan.model";
import UserModel from "../../User/models/user.model";
import { getQrLink } from "../../utils/Helpers/FindQr";
import { sendMail } from "../../utils/mails/sendmail";

export const updatePlanStatus = async (req: Request, res: Response) => {
  try {
    const userId = req.params.id;   // <-- FIXED
    const { status, adminComment } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status. Allowed values: approved, rejected",
      });
    }

    const plan = await planmodel.findOne({
      userId: new mongoose.Types.ObjectId(userId),
    });

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "Plan record not found",
      });
    }

    // Update plan
    plan.status = status;
    plan.adminComment = adminComment || "";
    await plan.save();

    const user = await UserModel.findById(plan.userId).lean();
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found for this plan",
      });
    }

    const qrCodeUrl = await getQrLink();

    let userMessage = `
      <p>Dear ${user.name || "User"},</p>
      <p>Your payment for the <strong>${plan.plan_name}</strong> plan has been <strong>${status.toUpperCase()}</strong>.</p>
    `;

    if (adminComment) {
      userMessage += `<p><strong>Admin Comment:</strong> ${adminComment}</p>`;
    }

    if (status === "rejected" && qrCodeUrl) {
      userMessage += `
        <p>If payment was insufficient, click below to complete the remaining amount:</p>
        <p><a href="${qrCodeUrl}" target="_blank">Complete Payment</a></p>
      `;
    }

    userMessage += `<p>Thank you for using our services.</p>`;

    if (user.email) {
      await sendMail({
        to: user.email,
        subject: `Payment Status - ${status.toUpperCase()}`,
        html: userMessage,
      });
    }

    await sendMail({
      to: config.get<string>("ADMIN_EMAIL"),
      subject: "Payment Status Updated",
      html: `
        <h3>Payment Status Updated</h3>
        <p><strong>User:</strong> ${user.name}</p>
        <p><strong>Member ID:</strong> ${user.memId || "N/A"}</p>
        <p><strong>Plan:</strong> ${plan.plan_name}</p>
        <p><strong>Status:</strong> ${status.toUpperCase()}</p>
        ${adminComment ? `<p><strong>Comment:</strong> ${adminComment}</p>` : ""}
      `,
    });

    return res.status(200).json({
      success: true,
      message: `Payment ${status} successfully`,
      data: plan,
    });

  } catch (error: any) {
    console.error("Error updating plan:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};