const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Notice = sequelize.define('Notice', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  society_id: { type: DataTypes.INTEGER, allowNull: false },
  title: { type: DataTypes.STRING(300), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  notice_type: { type: DataTypes.ENUM('general', 'maintenance', 'event', 'emergency', 'billing'), defaultValue: 'general' },
  priority: { type: DataTypes.ENUM('low', 'medium', 'high'), defaultValue: 'medium' },
  is_published: { type: DataTypes.BOOLEAN, defaultValue: true },
  publish_date: { type: DataTypes.DATEONLY },
  expiry_date: { type: DataTypes.DATEONLY },
  created_by: { type: DataTypes.INTEGER },
  updated_by: { type: DataTypes.INTEGER },
}, {
  tableName: 'notices',
});

module.exports = Notice;
