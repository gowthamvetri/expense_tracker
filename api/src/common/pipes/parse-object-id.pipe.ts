import { HttpStatus, Injectable, PipeTransform } from '@nestjs/common';
import { Types } from 'mongoose';
import { ERROR_CODES } from '../constants/error-codes';
import { AppException } from '../exceptions/app.exception';

@Injectable()
export class ParseObjectIdPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!Types.ObjectId.isValid(value)) {
      throw new AppException(
        ERROR_CODES.VALIDATION_ERROR,
        HttpStatus.BAD_REQUEST,
        'Invalid identifier format',
        [{ field: 'id', message: 'must be a valid ObjectId' }],
      );
    }
    return value;
  }
}
