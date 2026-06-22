const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Wing = sequelize.define('Wing', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING(100), allowNull: false, comment: 'Wing A, Tower 1, Block B' },
  description: { type: DataTypes.STRING(255) },
  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'wings',
});

module.exports = Wing;
