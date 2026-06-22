const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Flat = sequelize.define('Flat', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  wing_id: { type: DataTypes.INTEGER, allowNull: true },
  flat_number: { type: DataTypes.STRING(20), allowNull: false },
  floor: { type: DataTypes.INTEGER, defaultValue: 0 },
  flat_type: { type: DataTypes.STRING(50), comment: '1BHK, 2BHK, 3BHK, Studio, etc.' },
  area_sqft: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  ownership_status: { type: DataTypes.ENUM('owner', 'tenant', 'vacant'), defaultValue: 'owner' },
  occupancy_status: { type: DataTypes.ENUM('occupied', 'vacant'), defaultValue: 'occupied' },
  num_two_wheelers: { type: DataTypes.INTEGER, defaultValue: 0 },
  num_four_wheelers: { type: DataTypes.INTEGER, defaultValue: 0 },
  parking_slots: { type: DataTypes.STRING(100) },
  opening_balance: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0, comment: 'Positive = due from member, Negative = advance' },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  notes: { type: DataTypes.TEXT },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
  deleted_at: { type: DataTypes.DATE },
}, {
  tableName: 'flats',
  paranoid: true,
  deletedAt: 'deleted_at',
});

module.exports = Flat;
