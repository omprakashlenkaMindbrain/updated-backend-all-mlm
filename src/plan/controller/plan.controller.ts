import config from "config";
import { Request, Response } from "express";
import { sendMail } from "../../utils/mails/sendmail";
import { uploadfile } from "../../utils/upload";
import { planmodel } from "../model/plan.model";




export const plancontroller = async (req: Request, res: Response) => {
  try {
    const { plan_name } = req.body;

    const allowedPlans = ["gold", "silver", "premium", "platinum"];
    if (!plan_name || !allowedPlans.includes(plan_name.toLowerCase())) {
      return res.status(400).json({
        msg: "Please choose a valid plan: gold, silver, premium, platinum",
      });
    }

    // ✅ Check user authentication
    const user = res.locals.user;
    if (!user || !user._id) {
      return res.status(401).json({ message: "Unauthorized: user not found" });
    }

    // ✅ Get uploaded file (payment screenshot)
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const paymentFile = files?.payment_ss?.[0];
    if (!paymentFile) {
      return res.status(400).json({ msg: "Payment screenshot is required" });
    }

    // ✅ Upload file to Cloudinary
    const payment = await uploadfile(paymentFile.buffer, "payment_screenshots");
    if (!payment?.url) {
      return res.status(500).json({ msg: "Failed to upload payment screenshot" });
    }

    // ✅ Create plan entry in DB
    const planData = await planmodel.create({
      plan_name: plan_name.toLowerCase(),
      userId: user._id,
      payment_ss: payment.url,
    });

    return res
      .status(201)
      .json({ planData, msg: "Plan chosen successfully" });
  } catch (error: any) {
    console.error("Error creating plan:", error);
    return res
      .status(500)
      .json({ msg: "Plan not created", error: error.message });
  }
};



export const updatePaymentSS = async (req: Request, res: Response) => {
  try {
    const user = res.locals.user;

    if (!user || !user._id) {
      return res.status(404).json({ msg: "User not found" });
    }

    // find existing payment verification record
    const existingPayment = await planmodel.findOne({ userId: user._id });

    if (!existingPayment) {
      return res.status(404).json({ msg: "No payment record found" });
    }

    const files = req.files as { [key: string]: Express.Multer.File[] } | undefined;
    if (!files || !files.payment_ss?.length) {
      return res.status(400).json({ message: "Payment screenshot (payment_ss) is required" });
    }

    // upload new payment screenshot
    const paymentUpload = await uploadfile(files.payment_ss[0].buffer, "payment");

    if (!paymentUpload?.url) {
      return res.status(500).json({ message: "Failed to upload screenshot" });
    }

    // update the screenshot & reset status
    const updatedPayment = await planmodel.findOneAndUpdate(
      { userId: user._id },
      {
        payment_ss: paymentUpload.url,
        status: "pending", // reset status every time user updates screenshot
        updatedAt: new Date(),
      },
      { new: true }
    );

    // success response
    res.status(200).json({
      success: true,
      message: "Payment screenshot updated successfully",
      data: updatedPayment,
    });

    // send email to admin
    Promise.allSettled([
      sendMail({
        to: config.get<string>("ADMIN_EMAIL"),
        subject: "Payment Screenshot Updated",
        html: `
          <h2>Payment Screenshot Updated</h2>
          <p><strong>User:</strong> ${user.name}</p>
          <p><strong>User ID:</strong> ${user._id}</p>
          <p>Payment screenshot was updated at ${new Date().toLocaleString()}.</p>
        `,
      }),
    ]).catch((err) => console.error("Email send error:", err));
  } catch (err: any) {
    console.error("Error updating payment screenshot:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update payment screenshot",
      error: err.message,
    });
  }
};

