export const questions = [
    {
        id: 'best-sellers',
        label: 'Best sellers',
        title: 'Which dishes bring in the most money?',
        uses: 'JOIN, SUM, GROUP BY, ORDER BY',
        chart: 'bars',
        takeaway: 'Three dishes bring in just over half of the income: fish and chips, the beef burger and the steak and ale pie.',
        sql: `SELECT d.name AS dish,
       SUM(i.quantity) AS sold,
       SUM(i.quantity * i.price) AS revenue
FROM order_items i
JOIN dishes d ON d.id = i.dish_id
GROUP BY d.name
ORDER BY revenue DESC
LIMIT 8;`
    },
    {
        id: 'busy-hours',
        label: 'Busy hours',
        title: 'When do the orders come in?',
        uses: 'PostgreSQL date functions, GROUP BY on two columns',
        chart: 'heatmap',
        takeaway: 'Almost a third of all orders arrive on Friday and Saturday between 6pm and 9pm. Sunday is different: the rush is at lunchtime.',
        sql: `SELECT to_char(ordered_at, 'FMDay') AS day,
       EXTRACT(HOUR FROM ordered_at)::int AS hour,
       COUNT(*) AS orders
FROM orders
GROUP BY day, EXTRACT(ISODOW FROM ordered_at), hour
ORDER BY EXTRACT(ISODOW FROM ordered_at), hour;`
    },
    {
        id: 'returning',
        label: 'Returning customers',
        title: 'Who comes back, and who never ordered?',
        uses: 'LEFT JOIN, subquery, CASE',
        chart: 'bars',
        takeaway: '30 regular accounts place 69% of all orders, while 39 accounts have never ordered anything.',
        sql: `SELECT CASE
         WHEN c.orders = 0 THEN 'Never ordered'
         WHEN c.orders = 1 THEN 'Ordered once'
         WHEN c.orders < 10 THEN '2 to 9 orders'
         ELSE '10 or more orders'
       END AS customer_group,
       COUNT(*) AS customers,
       SUM(c.orders) AS orders
FROM (
  SELECT customers.id, COUNT(orders.id) AS orders
  FROM customers
  LEFT JOIN orders ON orders.customer_id = customers.id
  GROUP BY customers.id
) c
GROUP BY customer_group
ORDER BY MIN(c.orders);`
    },
    {
        id: 'order-sizes',
        label: 'Order sizes',
        title: 'How big is a typical order?',
        uses: 'CTE (WITH), CASE, AVG, ROUND',
        chart: 'bars',
        takeaway: 'Only 22% of the orders are large, but they bring in 40% of the income.',
        sql: `WITH totals AS (
  SELECT order_id, SUM(quantity * price) AS total
  FROM order_items
  GROUP BY order_id
)
SELECT CASE
         WHEN total < 25 THEN 'Small (under £25)'
         WHEN total < 60 THEN 'Medium (£25 to £60)'
         ELSE 'Large (£60 or more)'
       END AS order_size,
       COUNT(*) AS orders,
       ROUND(AVG(total), 2) AS average,
       SUM(total) AS revenue
FROM totals
GROUP BY order_size
ORDER BY average;`
    },
    {
        id: 'top-three',
        label: 'Top 3 per category',
        title: 'What are the top 3 dishes in each category?',
        uses: 'Window function (RANK), PARTITION BY, CTE',
        chart: 'groups',
        takeaway: 'Fish and chips leads the mains, sticky toffee pudding the desserts, local ale the drinks and the soup of the day the starters.',
        sql: `WITH ranked AS (
  SELECT d.category,
         d.name AS dish,
         SUM(i.quantity) AS sold,
         RANK() OVER (
           PARTITION BY d.category
           ORDER BY SUM(i.quantity) DESC
         ) AS place
  FROM order_items i
  JOIN dishes d ON d.id = i.dish_id
  GROUP BY d.category, d.name
)
SELECT category, place, dish, sold
FROM ranked
WHERE place <= 3
ORDER BY category, place;`
    },
    {
        id: 'duplicates',
        label: 'Duplicate accounts',
        title: 'Which customers signed up twice?',
        uses: 'Data cleaning with LOWER and TRIM, HAVING, STRING_AGG',
        chart: 'none',
        takeaway: 'Eight people have two accounts, because their email was typed with different capitals or an extra space. These should be merged before anyone counts customers.',
        sql: `SELECT LOWER(TRIM(email)) AS clean_email,
       COUNT(*) AS accounts,
       STRING_AGG(id::text, ', ' ORDER BY id) AS customer_ids
FROM customers
GROUP BY clean_email
HAVING COUNT(*) > 1
ORDER BY clean_email;`
    }
];
