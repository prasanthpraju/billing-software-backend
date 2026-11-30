
import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';

import nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  private readonly transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_APP_PASSWORD,
    },
  });

  async sendPasswordResetEmail(
    email: string,
    resetUrl: string,
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"Brand Box Billing" <${process.env.GMAIL_USER}>`,
        to: email,
        subject: 'Reset Your Brand Box Billing Password',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 24px;">
            <h2>Password Reset Request</h2>

            <p>We received a request to reset your Brand Box Billing account password.</p>

            <p>Click the button below to create a new password:</p>

            <a
              href="${resetUrl}"
              style="display: inline-block; padding: 12px 24px; background: #08A8E0; color: white; text-decoration: none; border-radius: 8px;"
            >
              Reset Password
            </a>

            <p>This link is valid for 15 minutes and can only be used once.</p>

            <p>If you did not request this, please ignore this email.</p>

            <p>Brand Box Billing Team</p>
          </div>
        `,
      });

      this.logger.log(`Password reset email sent to ${email}`);
    } catch (error) {
      this.logger.error('Failed to send password reset email', error);
      throw new InternalServerErrorException(
        'Unable to send password reset email',
      );
    }
  }
}
