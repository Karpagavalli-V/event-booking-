import mongoose, { Schema, type HydratedDocument } from 'mongoose';
import { EMAIL_PATTERN, USER_VALIDATION } from '../utils/validation';

export type UserRole = 'user' | 'admin';

export interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export type UserDocument = HydratedDocument<IUser>;

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [
        USER_VALIDATION.MIN_NAME_LENGTH,
        `Name must be at least ${USER_VALIDATION.MIN_NAME_LENGTH} characters long.`,
      ],
      maxlength: [
        USER_VALIDATION.MAX_NAME_LENGTH,
        `Name must be at most ${USER_VALIDATION.MAX_NAME_LENGTH} characters long.`,
      ],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_PATTERN, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['user', 'admin'],
        message: 'Role must be either user or admin.',
      },
      default: 'user',
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        if (ret._id !== undefined) {
          ret.id = String(ret._id);
          delete ret._id;
        }
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export const User = mongoose.model<IUser>('User', userSchema);
