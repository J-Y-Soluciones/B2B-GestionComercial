// backend/src/modules/products/infrastructure/controllers/product.controller.ts
import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Param,
  Query,
  Body,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../../auth/infrastructure/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../../auth/infrastructure/guards/roles.guard.js';
import { Roles } from '../../../auth/infrastructure/decorators/roles.decorator.js';
import { Role } from '@prisma/client';
import { ProductService } from '../../application/services/products.service.js';
import { ProductBulkImportService } from '../../application/services/product-bulk-import.service.js';
import { CreateProductDto } from '../../application/dtos/create-product.dto.js';
import { UpdateProductDto } from '../../application/dtos/update-product.dto.js';
import { SetSupplierStockDto } from '../../application/dtos/set-supplier-stock.dto.js';
import { SearchProductDto } from '../../application/dtos/search-product.dto.js';

@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ProductController {
  constructor(
    private readonly productService: ProductService,
    private readonly bulkImportService: ProductBulkImportService,
  ) {}

  @Get('search')
  @Roles(Role.ADMIN, Role.MANAGER, Role.SELLER, Role.WAREHOUSE)
  async search(
    @Query() filters: SearchProductDto,
    @Query('limit') limit?: string,
  ) {
    const parsedLimit = limit ? parseInt(limit, 10) : 20;
    return this.productService.search(filters, parsedLimit);
  }

  @Get('bulk/template')
  @Roles(Role.ADMIN, Role.MANAGER)
  async downloadBulkTemplate(@Res() res: Response): Promise<void> {
    const buffer = await this.bulkImportService.generateTemplate();
    res.set({
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition':
        'attachment; filename="plantilla_productos_vortex.xlsx"',
      'Content-Length': buffer.length,
    });
    res.end(buffer);
  }

  @Post('bulk/import')
  @Roles(Role.ADMIN, Role.MANAGER)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB máximo
    }),
  )
  async bulkImport(@UploadedFile() file?: { buffer: Buffer }) {
    if (!file?.buffer) {
      throw new BadRequestException('Debe adjuntar un archivo Excel (.xlsx).');
    }
    return this.bulkImportService.importFromExcel(file.buffer);
  }

  @Get('by-code/:code')
  @Roles(Role.ADMIN, Role.MANAGER, Role.SELLER, Role.WAREHOUSE)
  async findByInternalCode(@Param('code') code: string) {
    return this.productService.findByInternalCode(code);
  }

  @Get('by-barcode/:barcode')
  @Roles(Role.ADMIN, Role.MANAGER, Role.SELLER, Role.WAREHOUSE)
  async findByBarcode(@Param('barcode') barcode: string) {
    return this.productService.findByBarcode(barcode);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.MANAGER, Role.SELLER, Role.WAREHOUSE)
  async findById(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.productService.findById(id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(Role.ADMIN, Role.MANAGER)
  async create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Patch(':id')
  @Roles(Role.ADMIN, Role.MANAGER)
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(id, dto);
  }

  @Put(':id/stock')
  @Roles(Role.ADMIN, Role.MANAGER, Role.WAREHOUSE)
  async setSupplierStock(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SetSupplierStockDto,
  ) {
    return this.productService.setSupplierStock(id, dto);
  }
}
