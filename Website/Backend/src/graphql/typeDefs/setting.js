'use strict';

module.exports = `
  type UserSetting {
    user_id: ID!
    notif_orders: Boolean
    notif_admin_product_new: Boolean
    notif_admin_product_edit: Boolean
    notif_admin_sale: Boolean
    notif_hpp: Boolean
    notif_weekly: Boolean
    notif_promo: Boolean
    dark_mode: Boolean
    animations: Boolean
    click_sound: Boolean
    language: String
  }

  extend type Query {
    settings: UserSetting
  }
`;
