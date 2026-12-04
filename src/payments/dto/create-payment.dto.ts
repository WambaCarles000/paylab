import {
  IsEmail,
  IsEnum,
  IsNumber,
  IsPositive,
  IsString,
  Length,
  Matches,
  Max,
} from 'class-validator';

export enum PaymentCurrency {
  XAF = 'XAF',
}

export class CreatePaymentDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(10000000)
  amount: number;

  @IsEnum(PaymentCurrency)
  currency: PaymentCurrency;

  @IsEmail()
  customerEmail: string;

  @IsString()
  @Length(2, 100)
  customerName: string;

  @IsString()
  @Matches(/^237\d{9}$/)
  phone: string;

}