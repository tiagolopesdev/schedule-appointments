/** Estado do formulário de confirmação (useActionState). */
export type BookingFormState =
  | {
      error?: string;
      step?: "code";
      appointmentId?: string;
      holdExpiresAt?: string; // ISO
      phoneMasked?: string;
      devCode?: string; // só em desenvolvimento / teste (OTP_DEV_SHOW_CODE)
      resentAt?: number;
    }
  | undefined;
