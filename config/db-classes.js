const mysql = require("mysql2");
const config = require("./db-config");

// Example select with SUM, AVG, COUNT, GROUP BY, and HAVING conditions
// const result = await db
//   .select('your_table', ['field1', 'field2'], { col1: 'value1', col2: 'value2' })
//   .sum('numeric_column')
//   .avg('another_numeric_column')
//   .count('id')
//   .groupBy('grouping_column')
//   .having('count(id)', '>', 5)
//   .paginate(1, 10)
//   .sort('field1', 'ASC')
//   .join('INNER', 'other_table', 'your_table.id = other_table.id')
//   .execute();

const pool = mysql.createPool(config);

// Check if the database is connected
pool.getConnection((err, connection) => {
  if (err) {
    console.error("Database connection failed:", err);
  } else {
    console.log("Database connected successfully!");
    connection.release(); // Release the connection back to the pool
  }
});

class Database {
  constructor() {
    this.pool = mysql.createPool(config);
    this.query = "";
    this.params = [];
  }

  select(tableName, fieldsToSelect, conditions) {
    this.query = `SELECT ${
      fieldsToSelect ? fieldsToSelect.join(", ") : "*"
    } FROM ??`;
    this.params = [tableName];

    // Handle conditions
    if (conditions) {
      const whereConditions = [];

      // Treat all conditions as AND conditions
      const andConditions = [conditions];

      // Process AND conditions
      andConditions.forEach((andGroup) => {
        const andGroupConditions = Object.keys(andGroup).map(
          (key) => `${key} = ?`
        );
        whereConditions.push(`(${andGroupConditions.join(" AND ")})`);
        this.params.push(...Object.values(andGroup));
      });

      if (whereConditions.length > 0) {
        this.query += ` WHERE ${whereConditions.join(" AND ")}`;
      }
    }

    return this;
  }

  rowquery(sql, params = []) {
    this.query = sql;
    this.params = params;
    console.log("rowquery.this", this);
    return this;
  }

  insert(table, data) {
    this.query = `INSERT INTO ?? SET ?`;
    this.params = [table, data];
    return this;
  }

  update(table, data, condition) {
    this.query = `UPDATE ?? SET ? WHERE ?`;
    this.params = [table, data, condition];
    return this;
  }

  remove(table, data, condition) {
    this.query = `UPDATE ?? SET ? WHERE ?`;
    this.params = [table, data, condition];
    return this;
  }

  delete(table, condition) {
    this.query = `DELETE FROM ?? WHERE ?`;
    this.params = [table, condition];
    return this;
  }

  paginate(page, pageSize) {
    const offset = (page - 1) * pageSize;
    this.query += ` LIMIT ${pageSize} OFFSET ${offset}`;
    return this;
  }

  sort(field, order) {
    this.query += ` ORDER BY ${field} ${order}`;
    return this;
  }

  join(type, table, on, joinConditions) {
    if (type && table && on) {
      // Add the JOIN clause
      this.query += ` ${type} JOIN ${table} ON ${on}`;

      // Add additional conditions (to the ON clause, not WHERE)
      if (joinConditions) {
        const onConditions = Object.keys(joinConditions).map(
          (key) => `${key} = ?`
        );
        this.query += ` AND ${onConditions.join(" AND ")}`;
        this.params.push(...Object.values(joinConditions));
      }
    }

    return this;
  }

  join_old(type, table, on, joinConditions) {
    if (type && table && on) {
      this.query += ` ${type} JOIN ${table} ON ${on}`;

      if (joinConditions) {
        const whereConditions = [];

        // Process join conditions
        Object.keys(joinConditions).forEach((key) => {
          whereConditions.push(`${key} = ?`);
          this.params.push(joinConditions[key]);
        });

        if (whereConditions.length > 0) {
          this.query += ` AND ${whereConditions.join(" AND ")}`;
        }
      }
    }

    return this;
  }

  between(field, values) {
    this.query += ` ${field} BETWEEN ? AND ?`;
    this.params.push(...values);
    return this;
  }

  greaterThan(field, value) {
    this.query += ` ${field} > ?`;
    this.params.push(value);
    return this;
  }

  greaterThanOrEqual(field, value) {
    this.query += ` ${field} >= ?`;
    this.params.push(value);
    return this;
  }

  lessThan(field, value) {
    this.query += ` ${field} < ?`;
    this.params.push(value);
    return this;
  }

  lessThanOrEqual(field, value) {
    this.query += ` ${field} <= ?`;
    this.params.push(value);
    return this;
  }

  sum(field) {
    this.query += ` SUM(${field})`;
    return this;
  }

  avg(field) {
    this.query += ` AVG(${field})`;
    return this;
  }

  count(field) {
    this.query += ` COUNT(${field})`;
    return this;
  }

  groupBy(field) {
    this.query += ` GROUP BY ${field}`;
    return this;
  }

  having(field, condition, value) {
    this.query += ` HAVING ${field} ${condition} ?`;
    this.params.push(value);
    return this;
  }

  execute() {
    const finalQuery = this.query;
    const finalParams = this.params;

    if (process.env.NODE_ENV !== "production") {
      // console.log("**Query**: ", finalQuery, finalParams)
    }
    return this.pool
      .promise()
      .query(finalQuery, finalParams)
      .then(([rows]) => rows);
  }
}

module.exports = Database;
