const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Member = sequelize.define('Member', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  flat_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: true, comment: 'Links to users table for login' },
  name: { type: DataTypes.STRING(150), allowNull: false },
  mobile: { type: DataTypes.STRING(15), allowNull: false },
  alternate_mobile: { type: DataTypes.STRING(15) },
  email: { type: DataTypes.STRING(150) },
  relation: { type: DataTypes.ENUM('owner', 'tenant', 'family_member', 'other'), defaultValue: 'owner' },
  is_primary: { type: DataTypes.BOOLEAN, defaultValue: true, comment: 'Primary member of the flat' },
  id_proof_type: { type: DataTypes.STRING(50) },
  id_proof_number: { type: DataTypes.STRING(100) },
  move_in_date: { type: DataTypes.DATEONLY },
  move_out_date: { type: DataTypes.DATEONLY },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
  deleted_at: { type: DataTypes.DATE },
}, {
  tableName: 'members',
  paranoid: true,
  deletedAt: 'deleted_at',
});

module.exports = Member;
